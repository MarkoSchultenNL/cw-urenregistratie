import { dateStr } from "@/lib/dates";

/** Periodekeuze voor rapporten: weeknummer, maand of vrij van/tot. */
export type PeriodMode = "week" | "month" | "custom";
export type Period = { mode: PeriodMode; year: number; week: number; month: number; from: string; to: string; label: string };
export type PeriodParams = { mode?: string; year?: string; week?: string; month?: string; from?: string; to?: string };

export const MONTHS = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];

const iso = (d: Date) => d.toISOString().slice(0, 10);
const utc = (s: string) => new Date(s + "T00:00:00Z");
const isDate = (s?: string): s is string => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(utc(s).getTime());

/** ISO-weeknummer en bijbehorend weekjaar van een datum. */
export function isoWeek(date: string): { year: number; week: number } {
  const d = utc(date);
  d.setUTCDate(d.getUTCDate() + 3 - ((d.getUTCDay() + 6) % 7)); // donderdag van deze week
  const jan4 = new Date(Date.UTC(d.getUTCFullYear(), 0, 4));
  const week = 1 + Math.round(((d.getTime() - jan4.getTime()) / 86400000 - 3 + ((jan4.getUTCDay() + 6) % 7)) / 7);
  return { year: d.getUTCFullYear(), week };
}

/** Maandag van ISO-week `week` in `year`. */
function mondayOfWeek(year: number, week: number): Date {
  const jan4 = new Date(Date.UTC(year, 0, 4));
  const monday = new Date(jan4);
  monday.setUTCDate(jan4.getUTCDate() - ((jan4.getUTCDay() + 6) % 7) + (week - 1) * 7);
  return monday;
}

export function fmtDate(date: string, withYear = true): string {
  return utc(date).toLocaleDateString("nl-NL", { timeZone: "UTC", day: "numeric", month: "short", ...(withYear ? { year: "numeric" } : {}) });
}
const range = (from: string, to: string) => `${fmtDate(from, from.slice(0, 4) !== to.slice(0, 4))} t/m ${fmtDate(to)}`;

/** Leest de periode uit de URL-parameters; standaard de lopende maand. */
export function parsePeriod(p: PeriodParams): Period {
  const today = dateStr();
  const cur = isoWeek(today);
  const clamp = (v: string | undefined, min: number, max: number, dflt: number) => {
    const n = Math.trunc(Number(v));
    return v && Number.isFinite(n) && n >= min && n <= max ? n : dflt;
  };
  const mode: PeriodMode = p.mode === "week" || p.mode === "custom" ? p.mode : "month";
  const year = clamp(p.year, 2000, 2100, mode === "week" ? cur.year : Number(today.slice(0, 4)));
  const week = clamp(p.week, 1, 53, cur.week);
  const month = clamp(p.month, 1, 12, Number(today.slice(5, 7)));

  if (mode === "week") {
    const mon = mondayOfWeek(year, week);
    const sun = new Date(mon);
    sun.setUTCDate(mon.getUTCDate() + 6);
    return { mode, year, week, month, from: iso(mon), to: iso(sun), label: `Week ${week}, ${year} (${range(iso(mon), iso(sun))})` };
  }
  if (mode === "custom" && isDate(p.from) && isDate(p.to)) {
    const [from, to] = p.from <= p.to ? [p.from, p.to] : [p.to, p.from];
    return { mode, year, week, month, from, to, label: range(from, to) };
  }
  const from = iso(new Date(Date.UTC(year, month - 1, 1)));
  const to = iso(new Date(Date.UTC(year, month, 0)));
  // Aangepast zonder geldige datums: val terug op de maand, maar laat de keuze staan
  return { mode, year, week, month, from, to, label: `${MONTHS[month - 1][0].toUpperCase()}${MONTHS[month - 1].slice(1)} ${year}` };
}

/** Zelfde selectie als URL-parameters (voor de PDF-link). */
export function periodQuery(p: Period): Record<string, string> {
  if (p.mode === "week") return { mode: "week", year: String(p.year), week: String(p.week) };
  if (p.mode === "custom") return { mode: "custom", from: p.from, to: p.to };
  return { mode: "month", year: String(p.year), month: String(p.month) };
}
