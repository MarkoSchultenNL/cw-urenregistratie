import path from "node:path";
import fs from "node:fs";
import PDFDocument from "pdfkit";
import { fmtHours, fmtMoney, fmtQty, type HoursMaterialsReport } from "./hours-materials";

/**
 * PDF van het rapport "Uren en materialen" in de CoachWorkz-huisstijl
 * (#333333 / #ECAE35, Alegreya Sans, logo). Bedoeld om naar de klant te sturen.
 */
const DARK = "#333333";
const ACCENT = "#ecae35";
const LINE = "#dddddd";
const MUTED = "#777777";

const FONT_DIR = path.join(process.cwd(), "assets", "fonts");
const FONTS = {
  regular: path.join(FONT_DIR, "AlegreyaSans-Regular.ttf"),
  medium: path.join(FONT_DIR, "AlegreyaSans-Medium.ttf"),
  bold: path.join(FONT_DIR, "AlegreyaSans-Bold.ttf"),
};
const LOGO = path.join(process.cwd(), "public", "coachworkz-logo.png");

const MARGIN = 48;
const HEADER_H = 76;
const TOP = HEADER_H + 4 + 30; // onder de kopband
const BOTTOM = 64; // ruimte voor de voettekst

type Col = { label: string; width: number; align?: "left" | "right" };
type Cell = string;

export function renderHoursMaterialsPdf(report: HoursMaterialsReport, opts: { companyName?: string } = {}): Promise<Buffer> {
  const doc = new PDFDocument({
    size: "A4",
    margins: { top: TOP, bottom: BOTTOM, left: MARGIN, right: MARGIN },
    font: FONTS.regular,
    bufferPages: true,
    info: { Title: `${report.project.title} – uren en materialen`, Author: opts.companyName ?? "CoachWorkz" },
  });
  doc.registerFont("regular", FONTS.regular);
  doc.registerFont("medium", FONTS.medium);
  doc.registerFont("bold", FONTS.bold);

  const chunks: Buffer[] = [];
  doc.on("data", (c: Buffer) => chunks.push(c));
  const done = new Promise<Buffer>((resolve, reject) => {
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });

  const W = doc.page.width;
  const contentW = W - 2 * MARGIN;
  const hasLogo = fs.existsSync(LOGO);

  const drawHeader = () => {
    doc.save();
    doc.rect(0, 0, W, HEADER_H).fill(DARK);
    doc.rect(0, HEADER_H, W, 4).fill(ACCENT);
    if (hasLogo) doc.image(LOGO, MARGIN, 19, { height: 38 });
    else doc.font("medium").fontSize(20).fillColor("#ffffff").text(opts.companyName ?? "CoachWorkz", MARGIN, 26, { lineBreak: false });
    doc.font("regular").fontSize(11).fillColor("#ffffff").text("Uren en materialen", MARGIN, 32, { width: contentW, align: "right", lineBreak: false });
    doc.restore();
    doc.x = MARGIN;
    doc.y = TOP;
  };
  drawHeader();
  doc.on("pageAdded", drawHeader);

  const maxY = () => doc.page.height - BOTTOM;
  const ensure = (h: number) => {
    if (doc.y + h > maxY()) doc.addPage();
  };

  /* ----- Titel ----- */
  doc.font("medium").fontSize(24).fillColor(DARK).text(report.project.title, MARGIN, doc.y, { width: contentW });
  doc.moveDown(0.15);
  const sub = [report.project.number ? `Project ${report.project.number}` : null, report.period.label].filter(Boolean).join("  ·  ");
  doc.font("regular").fontSize(12).fillColor(MUTED).text(sub, MARGIN, doc.y, { width: contentW });
  doc.moveDown(1.4);

  /* ----- Tabellen ----- */
  const PAD_Y = 6;
  const cellOpts = (c: Col) => ({ width: c.width - 8, align: c.align ?? "left" }) as const;

  const heading = (text: string) => {
    ensure(70);
    const y = doc.y;
    doc.rect(MARGIN, y + 2, 4, 15).fill(ACCENT);
    doc.font("medium").fontSize(15).fillColor(DARK).text(text, MARGIN + 12, y, { width: contentW - 12 });
    doc.moveDown(0.5);
  };

  const tableHead = (cols: Col[]) => {
    const y = doc.y;
    let x = MARGIN;
    doc.font("bold").fontSize(8.5).fillColor(MUTED);
    for (const c of cols) {
      doc.text(c.label.toUpperCase(), x + 4, y + 4, { ...cellOpts(c), characterSpacing: 0.6, lineBreak: false });
      x += c.width;
    }
    const bottom = y + 20;
    doc.moveTo(MARGIN, bottom).lineTo(MARGIN + contentW, bottom).lineWidth(1).strokeColor(DARK).stroke();
    doc.y = bottom;
  };

  const row = (cols: Col[], cells: Cell[], o: { bold?: boolean; total?: boolean } = {}) => {
    doc.font(o.bold ? "bold" : "regular").fontSize(10.5);
    const h = Math.max(...cells.map((t, i) => doc.heightOfString(t || " ", cellOpts(cols[i])))) + 2 * PAD_Y;
    if (doc.y + h > maxY()) {
      doc.addPage();
      tableHead(cols);
      doc.font(o.bold ? "bold" : "regular").fontSize(10.5);
    }
    const y = doc.y;
    if (o.total) doc.moveTo(MARGIN, y).lineTo(MARGIN + contentW, y).lineWidth(1.5).strokeColor(ACCENT).stroke();
    let x = MARGIN;
    doc.fillColor(DARK);
    cells.forEach((t, i) => {
      doc.text(t, x + 4, y + PAD_Y, cellOpts(cols[i]));
      x += cols[i].width;
    });
    const bottom = y + h;
    if (!o.total) doc.moveTo(MARGIN, bottom).lineTo(MARGIN + contentW, bottom).lineWidth(0.5).strokeColor(LINE).stroke();
    doc.y = bottom;
  };

  const empty = (text: string) => {
    doc.font("regular").fontSize(10.5).fillColor(MUTED).text(text, MARGIN + 4, doc.y + PAD_Y, { width: contentW - 8 });
    doc.moveDown(0.5);
  };

  // Uren
  heading("Uren");
  const hCols: Col[] = [
    { label: "Taak", width: contentW - 170 - 70 },
    { label: "Medewerker", width: 170 },
    { label: "Uren", width: 70, align: "right" },
  ];
  if (report.hours.length === 0) empty("Geen uren geboekt in deze periode.");
  else {
    tableHead(hCols);
    for (const r of report.hours) row(hCols, [r.task, r.employee, fmtHours(r.minutes)]);
    row(hCols, ["Totaal", "", fmtHours(report.totalMinutes)], { bold: true, total: true });
  }
  doc.moveDown(2);

  // Materialen
  heading("Materialen");
  const mCols: Col[] = [
    { label: "Omschrijving", width: contentW - 80 - 90 - 90 },
    { label: "Aantal", width: 80, align: "right" },
    { label: "Eenheidsprijs", width: 90, align: "right" },
    { label: "Totaal", width: 90, align: "right" },
  ];
  if (report.materials.length === 0) empty("Geen materialen in deze periode.");
  else {
    tableHead(mCols);
    for (const r of report.materials) {
      row(mCols, [r.title, fmtQty(r.quantity) + (r.unit ? ` ${r.unit}` : ""), r.unitPrice === null ? "–" : fmtMoney(r.unitPrice), r.total === null ? "–" : fmtMoney(r.total)]);
    }
    row(mCols, ["Totaal", "", "", fmtMoney(report.materialsTotal)], { bold: true, total: true });
    doc.moveDown(0.6);
    ensure(16);
    doc.font("regular").fontSize(9).fillColor(MUTED).text("Bedragen exclusief btw.", MARGIN + 4, doc.y, { width: contentW - 8 });
  }

  /* ----- Voettekst met paginanummers ----- */
  const today = new Date().toLocaleDateString("nl-NL", { timeZone: "Europe/Amsterdam", day: "numeric", month: "long", year: "numeric" });
  const pages = doc.bufferedPageRange();
  for (let i = 0; i < pages.count; i++) {
    doc.switchToPage(pages.start + i);
    doc.page.margins.bottom = 0; // anders begint pdfkit een nieuwe pagina bij tekst in de marge
    const y = doc.page.height - 40;
    doc.moveTo(MARGIN, y - 8).lineTo(MARGIN + contentW, y - 8).lineWidth(0.5).strokeColor(LINE).stroke();
    doc.font("regular").fontSize(9).fillColor(MUTED);
    doc.text(`${opts.companyName ?? "CoachWorkz"}  ·  ${today}`, MARGIN, y, { width: contentW, align: "left", lineBreak: false });
    doc.text(`Pagina ${i + 1} van ${pages.count}`, MARGIN, y, { width: contentW, align: "right", lineBreak: false });
  }

  doc.end();
  return done;
}

/** Bestandsnaam voor de download, zonder vreemde tekens. */
export function pdfFileName(report: HoursMaterialsReport): string {
  const slug = (s: string) => s.normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "-").slice(0, 60);
  return `${slug(report.project.title) || "project"}_${report.period.from}_${report.period.to}.pdf`;
}
