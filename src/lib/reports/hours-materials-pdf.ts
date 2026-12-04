import { fmtHours, fmtMoney, fmtQty, type HoursMaterialsReport } from "./hours-materials";
import { createReportPdf, pdfName, type Col } from "./pdf-base";

/** PDF van het rapport "Uren en materialen per periode". Bedoeld om naar de klant te sturen. */
export function renderHoursMaterialsPdf(report: HoursMaterialsReport, opts: { companyName?: string } = {}): Promise<Buffer> {
  const pdf = createReportPdf({
    headerRight: "Uren en materialen",
    docTitle: `${report.project.title} – uren en materialen`,
    title: report.project.title,
    subtitle: [report.project.number ? `Project ${report.project.number}` : null, report.period.label].filter(Boolean).join("  ·  "),
    companyName: opts.companyName,
  });
  const W = pdf.contentW;

  pdf.heading("Uren");
  const hCols: Col[] = [
    { label: "Taak", width: W - 170 - 70 },
    { label: "Medewerker", width: 170 },
    { label: "Uren", width: 70, align: "right" },
  ];
  if (report.hours.length === 0) pdf.empty("Geen uren geboekt in deze periode.");
  else {
    pdf.tableHead(hCols);
    for (const r of report.hours) pdf.row(hCols, [r.task, r.employee, fmtHours(r.minutes)]);
    pdf.row(hCols, ["Totaal", "", fmtHours(report.totalMinutes)], { total: true });
  }
  pdf.gap(2);

  pdf.heading("Materialen");
  const mCols: Col[] = [
    { label: "Omschrijving", width: W - 80 - 90 - 90 },
    { label: "Aantal", width: 80, align: "right" },
    { label: "Eenheidsprijs", width: 90, align: "right" },
    { label: "Totaal", width: 90, align: "right" },
  ];
  if (report.materials.length === 0) pdf.empty("Geen materialen in deze periode.");
  else {
    pdf.tableHead(mCols);
    for (const r of report.materials) {
      pdf.row(mCols, [r.title, fmtQty(r.quantity) + (r.unit ? ` ${r.unit}` : ""), r.unitPrice === null ? "–" : fmtMoney(r.unitPrice), r.total === null ? "–" : fmtMoney(r.total)]);
    }
    pdf.row(mCols, ["Totaal", "", "", fmtMoney(report.materialsTotal)], { total: true });
    pdf.note("Bedragen exclusief btw.");
  }
  return pdf.finish();
}

/** Bestandsnaam voor de download. */
export function pdfFileName(report: HoursMaterialsReport): string {
  return pdfName(report.project.title || "project", report.period.from, report.period.to);
}
