import Link from "next/link";
import { getAdminSession } from "@/lib/auth";
import * as tl from "@/lib/teamleader/client";
import { Btn, Card, Notice, PageTitle, SourceBadge } from "@/components/admin/ui";
import { parsePeriod, periodQuery, type PeriodParams } from "@/lib/reports/period";
import { PeriodFields } from "@/components/admin/PeriodFields";
import { buildHoursMaterialsReport, fmtHours, fmtMoney, fmtQty, type HoursMaterialsReport } from "@/lib/reports/hours-materials";
import type { TlProject } from "@/lib/teamleader/types";

type SP = PeriodParams & { project?: string; undated?: string };

export default async function HoursMaterialsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const { tenantId } = (await getAdminSession())!;
  const sp = await searchParams;
  const period = parsePeriod(sp);
  const includeUndated = sp.undated === "1";

  let projects: TlProject[] = [];
  let report: HoursMaterialsReport | null = null;
  let error: string | null = null;
  try {
    projects = await tl.listAllProjects(tenantId);
    if (sp.project) {
      report = await buildHoursMaterialsReport(tenantId, sp.project, period, includeUndated);
      if (!report) error = "Dit project is niet (meer) gevonden in Teamleader.";
    }
  } catch (e) {
    error = (e as Error).message ?? "Gegevens ophalen uit Teamleader mislukt";
  }

  const query = new URLSearchParams({ ...(sp.project ? { project: sp.project } : {}), ...periodQuery(period), ...(includeUndated ? { undated: "1" } : {}) });
  const input = "rounded-lg border border-slate-300 px-2 py-1";
  const th = "py-2 pr-4 font-medium";

  return (
    <>
      <PageTitle
        actions={
          report && (
            <a
              href={`/admin/rapportage/uren-materiaal/pdf?${query}`}
              className="rounded-md bg-cw-accent px-3 py-1.5 text-sm font-semibold text-white hover:bg-cw-accent-dark"
            >
              PDF exporteren
            </a>
          )
        }
      >
        Uren en materialen per periode
      </PageTitle>
      <p className="-mt-4 mb-4 text-sm">
        <Link href="/admin/rapportage" className="text-cw-accent-dark hover:underline">
          ‹ Alle rapporten
        </Link>
        <span className="ml-3">
          <SourceBadge sources={["teamleader"]} />
        </span>
      </p>
      {error && <Notice kind="error">{error}</Notice>}

      <Card className="mb-6">
        <form className="flex flex-wrap items-end gap-x-8 gap-y-4 text-sm">
          <label className="block">
            <span className="font-semibold">Project</span>
            <br />
            <select name="project" defaultValue={sp.project ?? ""} required className={input + " mt-1 max-w-sm"}>
              <option value="" disabled>
                — kies een project —
              </option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                  {p.project_key ? ` (${p.project_key})` : ""}
                  {p.status === "closed" ? " · gesloten" : ""}
                </option>
              ))}
            </select>
          </label>
          <PeriodFields period={period} />
          {includeUndated && <input type="hidden" name="undated" value="1" />}
          <Btn>Tonen</Btn>
        </form>
      </Card>

      {!report && !error && <p className="text-slate-500">Kies een project en een periode en klik op Tonen.</p>}

      {report && (
        <>
          <div className="mb-4">
            <h2 className="font-cw text-2xl font-medium text-cw-dark">{report.project.title}</h2>
            <p className="text-sm text-slate-500">
              {report.project.number ? `Project ${report.project.number} · ` : ""}
              {report.period.label}
            </p>
          </div>

          <Card className="mb-6">
            <h3 className="mb-2 font-semibold">Uren</h3>
            {report.hours.length === 0 ? (
              <p className="text-slate-500">Geen uren geboekt in deze periode.</p>
            ) : (
              <table className="w-full text-sm">
                <thead className="border-b border-cw-dark text-left text-slate-500">
                  <tr>
                    <th className={th}>Taak</th>
                    <th className={th}>Medewerker</th>
                    <th className={th + " text-right"}>Uren</th>
                  </tr>
                </thead>
                <tbody>
                  {report.hours.map((r, i) => (
                    <tr key={i} className="border-b border-slate-100">
                      <td className="py-2 pr-4">{r.task}</td>
                      <td className="py-2 pr-4">{r.employee}</td>
                      <td className="py-2 pr-4 text-right tabular-nums">{fmtHours(r.minutes)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-cw-accent font-semibold">
                    <td className="py-2 pr-4" colSpan={2}>
                      Totaal
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums">{fmtHours(report.totalMinutes)}</td>
                  </tr>
                </tfoot>
              </table>
            )}
          </Card>

          <Card>
            <h3 className="mb-2 font-semibold">Materialen</h3>
            {report.undatedCount > 0 && (
              <Notice kind="info">
                {report.undatedCount === 1 ? "1 materiaalregel heeft" : `${report.undatedCount} materiaalregels hebben`} geen datum in Teamleader en {report.undatedCount === 1 ? "is" : "zijn"}{" "}
                {includeUndated ? "wél meegenomen" : "niet meegenomen"}.{" "}
                <Link
                  href={`?${new URLSearchParams({ project: report.project.id, ...periodQuery(period), ...(includeUndated ? {} : { undated: "1" }) })}`}
                  className="font-semibold underline"
                >
                  {includeUndated ? "Weglaten" : "Toch meenemen"}
                </Link>
              </Notice>
            )}
            {report.materials.length === 0 ? (
              <p className="text-slate-500">Geen materialen in deze periode.</p>
            ) : (
              <table className="w-full text-sm">
                <thead className="border-b border-cw-dark text-left text-slate-500">
                  <tr>
                    <th className={th}>Omschrijving</th>
                    <th className={th + " text-right"}>Aantal</th>
                    <th className={th + " text-right"}>Eenheidsprijs</th>
                    <th className={th + " text-right"}>Totaal</th>
                  </tr>
                </thead>
                <tbody>
                  {report.materials.map((r, i) => (
                    <tr key={i} className="border-b border-slate-100">
                      <td className="py-2 pr-4">{r.title}</td>
                      <td className="py-2 pr-4 text-right tabular-nums">
                        {fmtQty(r.quantity)}
                        {r.unit ? ` ${r.unit}` : ""}
                      </td>
                      <td className="py-2 pr-4 text-right tabular-nums">{r.unitPrice === null ? "–" : fmtMoney(r.unitPrice)}</td>
                      <td className="py-2 pr-4 text-right tabular-nums">{r.total === null ? "–" : fmtMoney(r.total)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-cw-accent font-semibold">
                    <td className="py-2 pr-4" colSpan={3}>
                      Totaal
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums">{fmtMoney(report.materialsTotal)}</td>
                  </tr>
                </tfoot>
              </table>
            )}
            {report.materialsWithoutPrice > 0 && (
              <p className="mt-2 text-xs text-slate-500">
                {report.materialsWithoutPrice === 1 ? "1 regel heeft" : `${report.materialsWithoutPrice} regels hebben`} geen eenheidsprijs in Teamleader en {report.materialsWithoutPrice === 1 ? "telt" : "tellen"} niet mee in het totaal.
              </p>
            )}
            <p className="mt-2 text-xs text-slate-500">Bedragen exclusief btw.</p>
          </Card>
        </>
      )}
    </>
  );
}
