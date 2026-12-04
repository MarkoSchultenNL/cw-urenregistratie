import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { parsePeriod } from "@/lib/reports/period";
import { buildEmployeeOverviewReport } from "@/lib/reports/employee-overview";
import { employeeOverviewFileName, renderEmployeeOverviewPdf } from "@/lib/reports/employee-overview-pdf";

export const dynamic = "force-dynamic";

/** PDF-export van het rapport "Medewerker overzicht" voor de gekozen selectie. */
export async function GET(req: Request) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Niet ingelogd" }, { status: 401 });
  const sp = Object.fromEntries(new URL(req.url).searchParams);
  try {
    const report = await buildEmployeeOverviewReport(session.tenantId, sp.employee && sp.employee !== "all" ? sp.employee : null, sp.project && sp.project !== "all" ? sp.project : null, parsePeriod(sp));
    if (!report) return NextResponse.json({ error: "Medewerker of project niet gevonden" }, { status: 404 });
    const pdf = await renderEmployeeOverviewPdf(report, { companyName: getSettings(session.tenantId).companyName.trim() || undefined });
    return new NextResponse(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${employeeOverviewFileName(report)}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (e) {
    console.error("[rapportage] pdf", e);
    return NextResponse.json({ error: (e as Error).message ?? "PDF maken mislukt" }, { status: 502 });
  }
}
