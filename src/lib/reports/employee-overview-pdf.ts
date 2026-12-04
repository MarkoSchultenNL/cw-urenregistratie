import { DIRECT_LABEL, materialTaskLabel, type EmployeeOverviewReport } from "./employee-overview";
import { fmtHours, fmtQty } from "./hours-materials";
import { createReportPdf, pdfName, type Col } from "./pdf-base";

/** PDF van het rapport "Medewerker overzicht". Voor intern gebruik. */
export function renderEmployeeOverviewPdf(report: EmployeeOverviewReport, opts: { companyName?: string } = {}): Promise<Buffer> {
  const single = report.singleEmployee;
  const pdf = createReportPdf({
    headerRight: "Medewerker overzicht",
    docTitle: `Medewerker overzicht – ${report.employeeLabel} – ${report.period.label}`,
    title: single ? report.employeeLabel : "Medewerker overzicht",
    subtitle: [single ? null : report.employeeLabel, report.projectLabel, report.period.label].filter(Boolean).join("  ·  "),
    companyName: opts.companyName,
  });
  const W = pdf.contentW;

  /* ----- Uren, per medewerker ----- */
  const hCols: Col[] = [
    { label: "Project / taak", width: W - 80 },
    { label: "Uren", width: 80, align: "right" },
  ];
  if (report.employees.length === 0) {
    pdf.heading("Uren");
    pdf.empty("Geen uren geboekt in deze periode.");
  }
  report.employees.forEach((e, idx) => {
    if (idx > 0) pdf.gap(2);
    pdf.heading(single ? "Uren" : `Uren ${e.name}`);
    if (e.hours.length === 0) pdf.empty("Geen uren geboekt in deze periode.");
    else {
      pdf.tableHead(hCols);
      for (const p of e.hours) {
        pdf.row(hCols, [p.project, fmtHours(p.minutes)], { group: true });
        for (const t of p.tasks) pdf.row(hCols, [t.task, fmtHours(t.minutes)], { indent: true });
      }
      pdf.row(hCols, [single ? "Totaal" : `Totaal ${e.name}`, fmtHours(e.totalMinutes)], { total: true });
    }
  });
  if (!single && report.employees.length > 1) {
    pdf.gap(1.5);
    pdf.totalLine("Totaal uren alle medewerkers", fmtHours(report.totalMinutes));
  }
  pdf.gap(2);

  /* ----- Materiaal, één tabel ----- */
  pdf.heading("Materiaal");
  // Bij één medewerker is de kolom Medewerker overbodig
  const qtyW = 80;
  const empW = single ? 0 : 120;
  const rest = W - qtyW - empW;
  const mCols: Col[] = [
    { label: "Project / taak", width: rest * 0.45 },
    { label: "Omschrijving", width: rest * 0.55 },
    ...(single ? [] : [{ label: "Medewerker", width: empW }]),
    { label: "Aantal", width: qtyW, align: "right" as const },
  ];
  if (report.materials.length === 0) pdf.empty("Geen materiaal in deze periode.");
  else {
    pdf.tableHead(mCols);
    for (const p of report.materials) {
      pdf.row(mCols, [p.project, "", ...(single ? [] : [""]), ""], { group: true });
      for (const l of p.lines) {
        pdf.row(mCols, [materialTaskLabel(l), l.title, ...(single ? [] : [l.employee ?? "–"]), fmtQty(l.quantity) + (l.unit ? ` ${l.unit}` : "")], { indent: true });
      }
    }
  }

  const notes = ["Uren: alle geboekte tijd in Teamleader. Materiaal op een taak: via de zuil geboekt."];
  if (report.hasDirect) notes.push(`"${DIRECT_LABEL}": in Teamleader rechtstreeks op het project gezet, niet via de zuil; daardoor niet aan een taak of medewerker te koppelen.`);
  if (report.hasUndated) notes.push(`"Geen datum": de regel heeft in Teamleader geen startdatum en staat er ongeacht de gekozen periode.`);
  pdf.note(notes.join(" "));
  return pdf.finish();
}

export function employeeOverviewFileName(report: EmployeeOverviewReport): string {
  return pdfName("Medewerker-overzicht", report.employeeLabel, report.period.from, report.period.to);
}
