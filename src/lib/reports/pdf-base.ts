import path from "node:path";
import fs from "node:fs";
import PDFDocument from "pdfkit";

/**
 * Gedeelde opmaak voor PDF-rapporten in de CoachWorkz-huisstijl
 * (#333333 / #ECAE35, Alegreya Sans, logo): kopband, titel, tabellen, voettekst.
 * Elk rapport bouwt hiermee zijn eigen inhoud op.
 */
const DARK = "#333333";
const ACCENT = "#ecae35";
const LINE = "#dddddd";
const MUTED = "#777777";
const GROUP_BG = "#f4f4f4";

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
const PAD_Y = 6;

export type Col = { label: string; width: number; align?: "left" | "right" };
export type RowOpts = {
  bold?: boolean;
  /** Totaalregel: gouden lijn erboven */
  total?: boolean;
  /** Groepskop: vet op lichte achtergrond */
  group?: boolean;
  /** Eerste cel inspringen (regels onder een groepskop) */
  indent?: boolean;
};

export function createReportPdf(o: { headerRight: string; docTitle: string; title: string; subtitle?: string; companyName?: string }) {
  const company = o.companyName ?? "CoachWorkz";
  const doc = new PDFDocument({
    size: "A4",
    margins: { top: TOP, bottom: BOTTOM, left: MARGIN, right: MARGIN },
    font: FONTS.regular,
    bufferPages: true,
    info: { Title: o.docTitle, Author: company },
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
    else doc.font("medium").fontSize(20).fillColor("#ffffff").text(company, MARGIN, 26, { lineBreak: false });
    doc.font("regular").fontSize(11).fillColor("#ffffff").text(o.headerRight, MARGIN, 32, { width: contentW, align: "right", lineBreak: false });
    doc.restore();
    doc.x = MARGIN;
    doc.y = TOP;
  };
  drawHeader();
  doc.on("pageAdded", drawHeader);

  const maxY = () => doc.page.height - BOTTOM;
  /** Begint een nieuwe pagina als er geen `h` punten ruimte meer is. */
  const ensure = (h: number) => {
    if (doc.y + h > maxY()) doc.addPage();
  };

  // Titel
  doc.font("medium").fontSize(24).fillColor(DARK).text(o.title, MARGIN, doc.y, { width: contentW });
  if (o.subtitle) {
    doc.moveDown(0.15);
    doc.font("regular").fontSize(12).fillColor(MUTED).text(o.subtitle, MARGIN, doc.y, { width: contentW });
  }
  doc.moveDown(1.4);

  const cellOpts = (c: Col, indent = false) => ({ width: c.width - 8 - (indent ? 12 : 0), align: c.align ?? "left" }) as const;

  /** Tussenkop met gouden streepje. `level` 1 = groot (bv. naam), 2 = normaal (bv. "Uren"). */
  const heading = (text: string, level: 1 | 2 = 2) => {
    ensure(level === 1 ? 110 : 70);
    const y = doc.y;
    const size = level === 1 ? 18 : 15;
    doc.rect(MARGIN, y + 2, 4, size).fill(ACCENT);
    doc.font("medium").fontSize(size).fillColor(DARK).text(text, MARGIN + 12, y, { width: contentW - 12 });
    doc.moveDown(level === 1 ? 0.6 : 0.5);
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

  const row = (cols: Col[], cells: string[], opts: RowOpts = {}) => {
    const bold = opts.bold || opts.group || opts.total;
    const setFont = () => doc.font(bold ? "bold" : "regular").fontSize(10.5);
    setFont();
    // Groepskop: de eerste cel mag doorlopen over de lege cellen ernaast
    let span = 1;
    if (opts.group) while (span < cells.length && cells[span] === "") span++;
    const spanW = cols.slice(0, span).reduce((a, c) => a + c.width, 0);
    const optsFor = (i: number) => (i === 0 && span > 1 ? ({ width: spanW - 8, align: "left" } as const) : cellOpts(cols[i], opts.indent && i === 0));
    const h = Math.max(...cells.map((t, i) => doc.heightOfString(t || " ", optsFor(i)))) + 2 * PAD_Y;
    // Een groepskop niet als laatste regel onderaan een pagina laten staan
    if (doc.y + h + (opts.group ? 26 : 0) > maxY()) {
      doc.addPage();
      tableHead(cols);
      setFont();
    }
    const y = doc.y;
    if (opts.group) doc.rect(MARGIN, y, contentW, h).fill(GROUP_BG);
    if (opts.total) doc.moveTo(MARGIN, y).lineTo(MARGIN + contentW, y).lineWidth(1.5).strokeColor(ACCENT).stroke();
    let x = MARGIN;
    doc.fillColor(DARK);
    cells.forEach((t, i) => {
      const ind = opts.indent && i === 0;
      if (t) doc.text(t, x + 4 + (ind ? 12 : 0), y + PAD_Y, optsFor(i));
      x += cols[i].width;
    });
    const bottom = y + h;
    if (!opts.total) doc.moveTo(MARGIN, bottom).lineTo(MARGIN + contentW, bottom).lineWidth(0.5).strokeColor(LINE).stroke();
    doc.y = bottom;
  };

  /** Grijze tekst als een tabel leeg is. */
  const empty = (text: string) => {
    doc.font("regular").fontSize(10.5).fillColor(MUTED).text(text, MARGIN + 4, doc.y + PAD_Y, { width: contentW - 8 });
    doc.moveDown(0.5);
  };

  /** Kleine grijze opmerking onder een tabel. */
  const note = (text: string) => {
    doc.moveDown(0.6);
    ensure(16);
    doc.font("regular").fontSize(9).fillColor(MUTED).text(text, MARGIN + 4, doc.y, { width: contentW - 8 });
  };

  /** Losse totaalregel buiten een tabel: vet, gouden lijn erboven, waarde rechts. */
  const totalLine = (label: string, value: string) => {
    ensure(40);
    const y = doc.y;
    doc.moveTo(MARGIN, y).lineTo(MARGIN + contentW, y).lineWidth(1.5).strokeColor(ACCENT).stroke();
    doc.font("bold").fontSize(11.5).fillColor(DARK);
    doc.text(value, MARGIN + 4, y + PAD_Y + 1, { width: contentW - 8, align: "right", lineBreak: false });
    doc.text(label, MARGIN + 4, y + PAD_Y + 1, { width: contentW - 100, lineBreak: false });
    doc.y = y + 28;
  };

  const gap = (lines: number) => {
    doc.moveDown(lines);
  };

  /** Zet de voettekst (naam, datum, paginanummers) en levert de PDF op. */
  const finish = (): Promise<Buffer> => {
    const today = new Date().toLocaleDateString("nl-NL", { timeZone: "Europe/Amsterdam", day: "numeric", month: "long", year: "numeric" });
    const pages = doc.bufferedPageRange();
    for (let i = 0; i < pages.count; i++) {
      doc.switchToPage(pages.start + i);
      doc.page.margins.bottom = 0; // anders begint pdfkit een nieuwe pagina bij tekst in de marge
      const y = doc.page.height - 40;
      doc.moveTo(MARGIN, y - 8).lineTo(MARGIN + contentW, y - 8).lineWidth(0.5).strokeColor(LINE).stroke();
      doc.font("regular").fontSize(9).fillColor(MUTED);
      doc.text(`${company}  ·  ${today}`, MARGIN, y, { width: contentW, align: "left", lineBreak: false });
      doc.text(`Pagina ${i + 1} van ${pages.count}`, MARGIN, y, { width: contentW, align: "right", lineBreak: false });
    }
    doc.end();
    return done;
  };

  return { contentW, heading, tableHead, row, totalLine, empty, note, gap, finish };
}

/** Veilige bestandsnaam uit losse delen. */
export function pdfName(...parts: string[]): string {
  const slug = (s: string) => s.normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "-").slice(0, 60);
  return parts.map(slug).filter(Boolean).join("_") + ".pdf";
}
