import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { parsePeriod } from "@/lib/reports/period";
import { buildHoursMaterialsReport } from "@/lib/reports/hours-materials";
import { pdfFileName, renderHoursMaterialsPdf } from "@/lib/reports/hours-materials-pdf";

export const dynamic = "force-dynamic";

/** PDF-export van het rapport "Uren en materialen" voor de gekozen selectie. */
export async function GET(req: Request) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Niet ingelogd" }, { status: 401 });
  const sp = Object.fromEntries(new URL(req.url).searchParams);
  if (!sp.project) return NextResponse.json({ error: "Kies eerst een project" }, { status: 400 });
  try {
    const report = await buildHoursMaterialsReport(session.tenantId, sp.project, parsePeriod(sp), sp.undated === "1");
    if (!report) return NextResponse.json({ error: "Project niet gevonden" }, { status: 404 });
    // Bedrijfsnaam uit Instellingen; niet de interne omgevingsnaam (die kan bv. "Staging" zijn)
    const pdf = await renderHoursMaterialsPdf(report, { companyName: getSettings(session.tenantId).companyName.trim() || undefined });
    return new NextResponse(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${pdfFileName(report)}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (e) {
    console.error("[rapportage] pdf", e);
    return NextResponse.json({ error: (e as Error).message ?? "PDF maken mislukt" }, { status: 502 });
  }
}
