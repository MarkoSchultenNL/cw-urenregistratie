import { and, eq, gte, isNotNull, lte } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import * as tl from "@/lib/teamleader/client";
import type { Period } from "./period";

/**
 * Rapport "Medewerker overzicht":
 * - uren per medewerker, gegroepeerd per project en taak — uit Teamleader (alle geboekte
 *   tijd, ook buiten de zuil om)
 * - één tabel materiaal, gegroepeerd per project en taak, met daarin
 *   · wat via de zuil op een taak is geboekt — uit het portaal (Teamleader koppelt
 *     materiaal niet aan een taak of medewerker)
 *   · wat rechtstreeks in Teamleader op het project is gezet — als "Op project geboekt"
 */
export type TaskHours = { task: string; minutes: number };
export type ProjectHours = { project: string; minutes: number; tasks: TaskHours[] };
export type EmployeeBlock = { name: string; totalMinutes: number; hours: ProjectHours[] };
export type MaterialLine = {
  /** Taaknaam, of DIRECT_LABEL voor materiaal dat rechtstreeks op het project is geboekt */
  task: string;
  title: string;
  unit: string | null;
  quantity: number;
  /** Wie het op de zuil boekte; null bij rechtstreeks op het project geboekt */
  employee: string | null;
  /** Rechtstreeks in Teamleader op het project gezet (niet via de zuil) */
  direct: boolean;
  /** Alleen bij direct: geen startdatum in Teamleader, dus niet aan een periode toe te wijzen */
  undated: boolean;
};
export type ProjectMaterials = { project: string; lines: MaterialLine[] };
export type EmployeeOverviewReport = {
  period: Period;
  /** Gekozen filters als tekst, bv. "Alle medewerkers" / "Alle projecten" */
  employeeLabel: string;
  projectLabel: string;
  /** true als er op één medewerker gefilterd is */
  singleEmployee: boolean;
  employees: EmployeeBlock[];
  totalMinutes: number;
  materials: ProjectMaterials[];
  hasDirect: boolean;
  hasUndated: boolean;
};

export const DIRECT_LABEL = "Op project geboekt";
const NO_PROJECT = "Zonder project";
const NO_TASK = "Zonder taak";
const nl = (a: string, b: string) => a.localeCompare(b, "nl");
const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * @param employeeId lokaal medewerker-id, of null voor alle medewerkers
 * @param projectId Teamleader project-id, of null voor alle projecten
 */
export async function buildEmployeeOverviewReport(tenantId: string, employeeId: string | null, projectId: string | null, period: Period): Promise<EmployeeOverviewReport | null> {
  const local = db.select().from(schema.employees).where(eq(schema.employees.tenantId, tenantId)).all();
  const selected = employeeId ? local.find((e) => e.id === employeeId) : null;
  if (employeeId && !selected) return null;
  const projects = await tl.listAllProjects(tenantId);
  const projectTitle = new Map(projects.map((p) => [p.id, p.title]));
  if (projectId && !projectTitle.has(projectId)) return null;

  /* ----- Uren uit Teamleader ----- */
  const entries = await tl.listTimeTracking(tenantId, { projectId, userId: selected?.tlUserId ?? null, from: period.from, to: period.to });
  const taskIds = [...new Set(entries.map((e) => e.taskId).filter((x): x is string => !!x))];
  const taskInfo = await tl.tasksByIds(tenantId, taskIds).catch(() => ({}) as Record<string, { title: string; projectId: string | null }>);

  const names = new Map(local.map((e) => [e.tlUserId, `${e.firstName} ${e.lastName}`.trim()]));
  const unknown = [...new Set(entries.map((e) => e.userId))].filter((id) => !names.has(id));
  if (unknown.length) {
    const extra = await tl.userNames(tenantId, unknown).catch(() => ({}) as Record<string, string>);
    for (const [id, name] of Object.entries(extra)) names.set(id, name);
  }

  // Projecten die in dit rapport voorkomen (voor het rechtstreeks geboekte materiaal)
  const scope = new Set<string>(projectId ? [projectId] : []);

  const hoursPerUser = new Map<string, Map<string, Map<string, number>>>();
  // Gekozen medewerker altijd tonen, ook zonder uren
  if (selected) hoursPerUser.set(selected.tlUserId, new Map());
  for (const e of entries) {
    const pid = e.projectId ?? (e.taskId ? (taskInfo[e.taskId]?.projectId ?? null) : null);
    if (pid) scope.add(pid);
    const project = pid ? (projectTitle.get(pid) ?? "Onbekend project") : NO_PROJECT;
    const task = e.taskId ? (taskInfo[e.taskId]?.title ?? "Onbekende taak") : NO_TASK;
    const byProject = hoursPerUser.get(e.userId) ?? new Map<string, Map<string, number>>();
    const byTask = byProject.get(project) ?? new Map<string, number>();
    byTask.set(task, (byTask.get(task) ?? 0) + e.seconds);
    byProject.set(project, byTask);
    hoursPerUser.set(e.userId, byProject);
  }
  const employees: EmployeeBlock[] = [...hoursPerUser.entries()]
    .map(([userId, byProject]) => {
      const hours: ProjectHours[] = [...byProject.entries()]
        .map(([project, tasks]) => {
          const rows = [...tasks.entries()].map(([task, seconds]) => ({ task, minutes: Math.round(seconds / 60) })).sort((x, y) => nl(x.task, y.task));
          return { project, tasks: rows, minutes: rows.reduce((s, r) => s + r.minutes, 0) };
        })
        .sort((x, y) => nl(x.project, y.project));
      return { name: names.get(userId) ?? "Onbekende medewerker", totalMinutes: hours.reduce((s, p) => s + p.minutes, 0), hours };
    })
    .sort((x, y) => nl(x.name, y.name));

  /* ----- Materiaal: één tabel per project ----- */
  const units = await tl.listUnits(tenantId).catch(() => ({}) as Record<string, string>);
  const perProject = new Map<string, Map<string, MaterialLine>>();
  const add = (project: string, key: string, line: Omit<MaterialLine, "quantity">, quantity: number) => {
    const lines = perProject.get(project) ?? new Map<string, MaterialLine>();
    const cur = lines.get(key) ?? { ...line, quantity: 0 };
    cur.quantity = round2(cur.quantity + quantity);
    lines.set(key, cur);
    perProject.set(project, lines);
  };

  // 1. Via de zuil op een taak geboekt (portaal)
  const te = schema.timeEntries;
  const conds = [eq(te.tenantId, tenantId), gte(te.date, period.from), lte(te.date, period.to)];
  if (selected) conds.push(eq(te.employeeId, selected.id));
  if (projectId) conds.push(eq(te.tlProjectId, projectId));
  const usages = db
    .select({
      first: schema.employees.firstName,
      last: schema.employees.lastName,
      project: te.projectName,
      tlProjectId: te.tlProjectId,
      task: te.taskName,
      title: schema.materialUsages.productName,
      productId: schema.materialUsages.tlProductId,
      unitId: schema.products.unitId,
      quantity: schema.materialUsages.quantity,
    })
    .from(schema.materialUsages)
    .innerJoin(te, eq(te.id, schema.materialUsages.timeEntryId))
    .innerJoin(schema.employees, eq(schema.employees.id, te.employeeId))
    .leftJoin(schema.products, eq(schema.products.id, schema.materialUsages.tlProductId))
    .where(and(...conds))
    .all();
  for (const u of usages) {
    scope.add(u.tlProjectId);
    const employee = `${u.first} ${u.last}`.trim();
    // Naam zoals nu in Teamleader, anders de naam van toen de boeking gemaakt werd
    const project = projectTitle.get(u.tlProjectId) ?? u.project;
    add(project, `z|${u.task}|${u.productId}|${u.title}|${employee}`, { task: u.task, title: u.title, unit: u.unitId ? (units[u.unitId] ?? null) : null, employee, direct: false, undated: false }, u.quantity);
  }

  // 2. Rechtstreeks in Teamleader op het project gezet: alles op het project dat níet door de zuil is aangemaakt
  const viaZuil = new Set(
    db
      .select({ id: schema.materialUsages.tlMaterialId })
      .from(schema.materialUsages)
      .where(and(eq(schema.materialUsages.tenantId, tenantId), isNotNull(schema.materialUsages.tlMaterialId)))
      .all()
      .map((r) => r.id as string),
  );
  const scopeIds = [...scope].filter((id) => projectTitle.has(id));
  for (let i = 0; i < scopeIds.length; i += 4) {
    const batch = scopeIds.slice(i, i + 4);
    const lists = await Promise.all(batch.map((id) => tl.listProjectMaterials(tenantId, id)));
    batch.forEach((id, j) => {
      for (const m of lists[j]) {
        if (viaZuil.has(m.id)) continue;
        const quantity = m.quantity ?? 0;
        if (quantity === 0) continue;
        // Teamleader kent geen invoerdatum: met startdatum moet die in de periode vallen, zonder datum altijd tonen (gemarkeerd)
        if (m.startDate && (m.startDate < period.from || m.startDate > period.to)) continue;
        const undated = !m.startDate;
        add(projectTitle.get(id)!, `d|${m.productId ?? ""}|${m.title}|${m.unitId ?? ""}|${undated}`, { task: DIRECT_LABEL, title: m.title, unit: m.unitId ? (units[m.unitId] ?? null) : null, employee: null, direct: true, undated }, quantity);
      }
    });
  }

  const materials: ProjectMaterials[] = [...perProject.entries()]
    .map(([project, lines]) => ({
      project,
      // Eerst wat op een taak is geboekt, daarna wat rechtstreeks op het project staat
      lines: [...lines.values()].sort((x, y) => Number(x.direct) - Number(y.direct) || nl(x.task, y.task) || nl(x.title, y.title) || nl(x.employee ?? "", y.employee ?? "")),
    }))
    .sort((x, y) => nl(x.project, y.project));
  const allLines = materials.flatMap((p) => p.lines);

  return {
    period,
    employeeLabel: selected ? `${selected.firstName} ${selected.lastName}`.trim() : "Alle medewerkers",
    projectLabel: projectId ? (projectTitle.get(projectId) ?? "") : "Alle projecten",
    singleEmployee: !!selected,
    employees,
    totalMinutes: employees.reduce((s, e) => s + e.totalMinutes, 0),
    materials,
    hasDirect: allLines.some((l) => l.direct),
    hasUndated: allLines.some((l) => l.undated),
  };
}

/** Tekst voor de kolom Taak: taaknaam, of "Op project geboekt" (met "geen datum" als dat zo is). */
export const materialTaskLabel = (l: MaterialLine) => (l.direct && l.undated ? `${DIRECT_LABEL} (geen datum)` : l.task);
