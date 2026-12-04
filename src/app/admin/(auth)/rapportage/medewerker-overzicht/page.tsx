import Link from "next/link";
import { Fragment } from "react";
import { asc, eq } from "drizzle-orm";
import { getAdminSession } from "@/lib/auth";
import { db, schema } from "@/lib/db";
import * as tl from "@/lib/teamleader/client";
import { Btn, Card, Notice, PageTitle, SourceBadge } from "@/components/admin/ui";
import { PeriodFields } from "@/components/admin/PeriodFields";
import { parsePeriod, periodQuery, type PeriodParams } from "@/lib/reports/period";
import { DIRECT_LABEL, buildEmployeeOverviewReport, materialTaskLabel, type EmployeeOverviewReport } from "@/lib/reports/employee-overview";
import { fmtHours, fmtQty } from "@/lib/reports/hours-materials";
import type { TlProject } from "@/lib/teamleader/types";

type SP = PeriodParams & { employee?: string; project?: string; show?: string };

export default async function EmployeeOverviewPage({ searchParams }: { searchParams: Promise<SP> }) {
  const { tenantId } = (await getAdminSession())!;
  const sp = await searchParams;
  const period = parsePeriod(sp);
  const employee = sp.employee && sp.employee !== "all" ? sp.employee : null;
  const project = sp.project && sp.project !== "all" ? sp.project : null;

  const employees = db.select().from(schema.employees).where(eq(schema.employees.tenantId, tenantId)).orderBy(asc(schema.employees.firstName), asc(schema.employees.lastName)).all();
  let projects: TlProject[] = [];
  let report: EmployeeOverviewReport | null = null;
  let error: string | null = null;
  try {
    projects = await tl.listAllProjects(tenantId);
    if (sp.show === "1") {
      report = await buildEmployeeOverviewReport(tenantId, employee, project, period);
      if (!report) error = "De gekozen medewerker of het project is niet (meer) gevonden.";
    }
  } catch (e) {
    error = (e as Error).message ?? "Gegevens ophalen uit Teamleader mislukt";
  }

  const query = new URLSearchParams({ employee: employee ?? "all", project: project ?? "all", ...periodQuery(period) });
  const input = "rounded-lg border border-slate-300 px-2 py-1";
  const th = "py-2 pr-4 font-medium";
  const single = !!report?.singleEmployee;

  return (
    <>
      <PageTitle
        actions={
          report && (
            <a href={`/admin/rapportage/medewerker-overzicht/pdf?${query}`} className="rounded-md bg-cw-accent px-3 py-1.5 text-sm font-semibold text-white hover:bg-cw-accent-dark">
              PDF exporteren
            </a>
          )
        }
      >
        Medewerker overzicht
      </PageTitle>
      <p className="-mt-4 mb-4 text-sm">
        <Link href="/admin/rapportage" className="text-cw-accent-dark hover:underline">
          ‹ Alle rapporten
        </Link>
        <span className="ml-3">
          <SourceBadge sources={["teamleader", "portal"]} />
        </span>
      </p>
      {error && <Notice kind="error">{error}</Notice>}

      <Card className="mb-6">
        <form className="flex flex-wrap items-end gap-x-8 gap-y-4 text-sm">
          <input type="hidden" name="show" value="1" />
          <div className="flex flex-col gap-3">
            <label className="block">
              <span className="font-semibold">Medewerker</span>
              <br />
              <select name="employee" defaultValue={employee ?? "all"} className={input + " mt-1 w-72"}>
                <option value="all">Alle medewerkers</option>
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.firstName} {e.lastName}
                    {e.tlStatus !== "active" ? " · gedeactiveerd" : ""}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="font-semibold">Project</span>
              <br />
              <select name="project" defaultValue={project ?? "all"} className={input + " mt-1 w-72"}>
                <option value="all">Alle projecten</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                    {p.project_key ? ` (${p.project_key})` : ""}
                    {p.status === "closed" ? " · gesloten" : ""}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <PeriodFields period={period} />
          <Btn>Tonen</Btn>
        </form>
      </Card>

      {!report && !error && <p className="text-slate-500">Kies medewerker, project en periode en klik op Tonen.</p>}

      {report && (
        <>
          <p className="mb-4 text-sm text-slate-500">
            {report.employeeLabel} · {report.projectLabel} · {report.period.label}
          </p>

          {report.employees.length === 0 && (
            <Card className="mb-6">
              <h2 className="mb-1 font-semibold">Uren</h2>
              <p className="text-slate-500">Geen uren geboekt in deze periode.</p>
            </Card>
          )}
          {report.employees.map((e) => (
            <Card key={e.name} className="mb-6">
              <h2 className="mb-2 font-cw text-2xl font-medium text-cw-dark">{single ? "Uren" : `Uren ${e.name}`}</h2>
              {e.hours.length === 0 ? (
                <p className="text-slate-500">Geen uren geboekt in deze periode.</p>
              ) : (
                <table className="w-full text-sm">
                  <thead className="border-b border-cw-dark text-left text-slate-500">
                    <tr>
                      <th className={th}>Project / taak</th>
                      <th className={th + " text-right"}>Uren</th>
                    </tr>
                  </thead>
                  <tbody>
                    {e.hours.map((p) => (
                      <Fragment key={p.project}>
                        <tr className="border-b border-slate-100 bg-slate-50 font-semibold">
                          <td className="py-2 pl-2 pr-4">{p.project}</td>
                          <td className="py-2 pr-4 text-right tabular-nums">{fmtHours(p.minutes)}</td>
                        </tr>
                        {p.tasks.map((t) => (
                          <tr key={t.task} className="border-b border-slate-100">
                            <td className="py-2 pl-6 pr-4">{t.task}</td>
                            <td className="py-2 pr-4 text-right tabular-nums">{fmtHours(t.minutes)}</td>
                          </tr>
                        ))}
                      </Fragment>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-cw-accent font-semibold">
                      <td className="py-2 pl-2 pr-4">Totaal</td>
                      <td className="py-2 pr-4 text-right tabular-nums">{fmtHours(e.totalMinutes)}</td>
                    </tr>
                  </tfoot>
                </table>
              )}
            </Card>
          ))}
          {!single && report.employees.length > 1 && (
            <p className="mb-6 text-right font-semibold">
              Totaal uren alle medewerkers: <span className="tabular-nums">{fmtHours(report.totalMinutes)}</span>
            </p>
          )}

          <Card className="mb-4">
            <h2 className="mb-2 font-cw text-2xl font-medium text-cw-dark">Materiaal</h2>
            {report.materials.length === 0 ? (
              <p className="text-slate-500">Geen materiaal in deze periode.</p>
            ) : (
              <table className="w-full text-sm">
                <thead className="border-b border-cw-dark text-left text-slate-500">
                  <tr>
                    <th className={th}>Project / taak</th>
                    <th className={th}>Omschrijving</th>
                    {!single && <th className={th}>Medewerker</th>}
                    <th className={th + " text-right"}>Aantal</th>
                  </tr>
                </thead>
                <tbody>
                  {report.materials.map((p) => (
                    <Fragment key={p.project}>
                      <tr className="border-b border-slate-100 bg-slate-50 font-semibold">
                        <td className="py-2 pl-2 pr-4" colSpan={single ? 3 : 4}>
                          {p.project}
                        </td>
                      </tr>
                      {p.lines.map((l, i) => (
                        <tr key={i} className="border-b border-slate-100">
                          <td className={"py-2 pl-6 pr-4" + (l.direct ? " italic text-slate-600" : "")}>{materialTaskLabel(l)}</td>
                          <td className="py-2 pr-4">{l.title}</td>
                          {!single && <td className="py-2 pr-4">{l.employee ?? "–"}</td>}
                          <td className="py-2 pr-4 text-right tabular-nums">
                            {fmtQty(l.quantity)}
                            {l.unit ? ` ${l.unit}` : ""}
                          </td>
                        </tr>
                      ))}
                    </Fragment>
                  ))}
                </tbody>
              </table>
            )}
          </Card>
          <p className="text-xs text-slate-500">
            Uren: alle geboekte tijd in Teamleader. Materiaal op een taak: via de zuil geboekt.
            {report.hasDirect && <> &quot;{DIRECT_LABEL}&quot;: in Teamleader rechtstreeks op het project gezet, niet via de zuil; daardoor niet aan een taak of medewerker te koppelen.</>}
            {report.hasUndated && <> &quot;Geen datum&quot;: de regel heeft in Teamleader geen startdatum en staat er ongeacht de gekozen periode.</>}
          </p>
        </>
      )}
    </>
  );
}
