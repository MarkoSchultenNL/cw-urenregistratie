import { and, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import * as tl from "@/lib/teamleader/client";
import type { Period } from "./period";

/**
 * Rapport "Uren en materialen per periode" voor één project, op basis van Teamleader:
 * - uren: alle geboekte tijd op het project in de periode, opgeteld per taak en medewerker
 * - materialen: materiaalregels van het project in de periode, gelijke regels samengevoegd
 */
export type HoursRow = { task: string; employee: string; minutes: number };
export type MaterialRow = { title: string; unit: string | null; quantity: number; unitPrice: number | null; total: number | null };
export type HoursMaterialsReport = {
  project: { id: string; title: string; number: number | null };
  period: Period;
  hours: HoursRow[];
  totalMinutes: number;
  materials: MaterialRow[];
  materialsTotal: number;
  /** Aantal materiaalregels waarvan een prijs ontbreekt (tellen niet mee in het totaal) */
  materialsWithoutPrice: number;
  /** Materiaalregels zonder datum: niet aan een periode toe te wijzen */
  undatedCount: number;
  includeUndated: boolean;
};

const round2 = (n: number) => Math.round(n * 100) / 100;

export async function buildHoursMaterialsReport(tenantId: string, projectId: string, period: Period, includeUndated: boolean): Promise<HoursMaterialsReport | null> {
  const project = (await tl.listAllProjects(tenantId)).find((p) => p.id === projectId);
  if (!project) return null;

  const [entries, tasks, materials, units] = await Promise.all([
    tl.listTimeTracking(tenantId, { projectId, from: period.from, to: period.to }),
    tl.listTasks(tenantId, projectId),
    tl.listProjectMaterials(tenantId, projectId),
    tl.listUnits(tenantId).catch(() => ({}) as Record<string, string>),
  ]);

  /* ----- Uren: per taak en medewerker ----- */
  const taskOrder = new Map(tasks.map((t, i) => [t.id, i]));
  const taskTitle = new Map(tasks.map((t) => [t.id, t.title]));
  const local = db.select().from(schema.employees).where(eq(schema.employees.tenantId, tenantId)).all();
  const names = new Map(local.map((e) => [e.tlUserId, `${e.firstName} ${e.lastName}`.trim()]));
  const unknown = [...new Set(entries.map((e) => e.userId))].filter((id) => !names.has(id));
  if (unknown.length) {
    const extra = await tl.userNames(tenantId, unknown).catch(() => ({}) as Record<string, string>);
    for (const [id, name] of Object.entries(extra)) names.set(id, name);
  }
  const sums = new Map<string, { taskId: string | null; userId: string; seconds: number }>();
  for (const e of entries) {
    const key = `${e.taskId ?? ""}|${e.userId}`;
    const cur = sums.get(key) ?? { taskId: e.taskId, userId: e.userId, seconds: 0 };
    cur.seconds += e.seconds;
    sums.set(key, cur);
  }
  const hours = [...sums.values()]
    .map((s) => ({
      order: s.taskId ? (taskOrder.get(s.taskId) ?? 9998) : 9999,
      task: s.taskId ? (taskTitle.get(s.taskId) ?? "Onbekende taak") : "Zonder taak",
      employee: names.get(s.userId) ?? "Onbekende medewerker",
      minutes: Math.round(s.seconds / 60),
    }))
    .sort((a, b) => a.order - b.order || a.task.localeCompare(b.task, "nl") || a.employee.localeCompare(b.employee, "nl"))
    .map(({ task, employee, minutes }) => ({ task, employee, minutes }));

  /* ----- Materialen ----- */
  // Datum: startdatum uit Teamleader; anders de boekdatum van de zuil (materiaal dat via de zuil is geboekt).
  const missing = materials.filter((m) => !m.startDate).map((m) => m.id);
  const zuilDates = new Map<string, string>();
  if (missing.length) {
    const rows = db
      .select({ tlMaterialId: schema.materialUsages.tlMaterialId, date: schema.timeEntries.date })
      .from(schema.materialUsages)
      .innerJoin(schema.timeEntries, eq(schema.timeEntries.id, schema.materialUsages.timeEntryId))
      .where(and(eq(schema.materialUsages.tenantId, tenantId), inArray(schema.materialUsages.tlMaterialId, missing)))
      .all();
    for (const r of rows) if (r.tlMaterialId) zuilDates.set(r.tlMaterialId, r.date);
  }
  let undatedCount = 0;
  const grouped = new Map<string, MaterialRow>();
  for (const m of materials) {
    const date = m.startDate ?? zuilDates.get(m.id) ?? null;
    if (!date) {
      undatedCount++;
      if (!includeUndated) continue;
    } else if (date < period.from || date > period.to) continue;
    const quantity = m.quantity ?? 0;
    if (quantity === 0) continue;
    const key = `${m.productId ?? m.title}|${m.title}|${m.unitPrice ?? "-"}|${m.unitId ?? ""}`;
    const cur = grouped.get(key) ?? { title: m.title, unit: m.unitId ? (units[m.unitId] ?? null) : null, quantity: 0, unitPrice: m.unitPrice, total: null };
    cur.quantity = round2(cur.quantity + quantity);
    grouped.set(key, cur);
  }
  const rows = [...grouped.values()]
    .map((r) => ({ ...r, total: r.unitPrice === null ? null : round2(r.quantity * r.unitPrice) }))
    .sort((a, b) => a.title.localeCompare(b.title, "nl"));

  return {
    project: { id: project.id, title: project.title, number: project.project_key ?? null },
    period,
    hours,
    totalMinutes: hours.reduce((a, r) => a + r.minutes, 0),
    materials: rows,
    materialsTotal: round2(rows.reduce((a, r) => a + (r.total ?? 0), 0)),
    materialsWithoutPrice: rows.filter((r) => r.total === null).length,
    undatedCount,
    includeUndated,
  };
}

export const fmtHours = (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
export const fmtMoney = (n: number) => new Intl.NumberFormat("nl-NL", { style: "currency", currency: "EUR" }).format(n);
export const fmtQty = (n: number) => new Intl.NumberFormat("nl-NL", { maximumFractionDigits: 2 }).format(n);
