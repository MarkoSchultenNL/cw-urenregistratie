import { MONTHS, type Period } from "@/lib/reports/period";

const input = "rounded-lg border border-slate-300 px-2 py-1";

/** Periodekeuze voor rapporten: week, maand of aangepast van/tot. Leest uit met parsePeriod. */
export function PeriodFields({ period }: { period: Period }) {
  return (
    <fieldset>
      <legend className="font-semibold">Periode</legend>
      <div className="mt-1 flex flex-col gap-2">
        <label className="flex items-center gap-2">
          <input type="radio" name="mode" value="week" defaultChecked={period.mode === "week"} />
          <span className="w-20">Week</span>
          <input type="number" name="week" min={1} max={53} defaultValue={period.week} className={input + " w-20"} aria-label="Weeknummer" />
        </label>
        <label className="flex items-center gap-2">
          <input type="radio" name="mode" value="month" defaultChecked={period.mode === "month"} />
          <span className="w-20">Maand</span>
          <select name="month" defaultValue={period.month} className={input} aria-label="Maand">
            {MONTHS.map((m, i) => (
              <option key={m} value={i + 1}>
                {m}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2">
          <span className="ml-6 w-20 text-slate-500">Jaar</span>
          <input type="number" name="year" min={2000} max={2100} defaultValue={period.year} className={input + " w-24"} aria-label="Jaar" />
          <span className="text-xs text-slate-500">voor week of maand</span>
        </label>
        <label className="flex items-center gap-2">
          <input type="radio" name="mode" value="custom" defaultChecked={period.mode === "custom"} />
          <span className="w-20">Aangepast</span>
          <input type="date" name="from" defaultValue={period.from} className={input} aria-label="Van" />
          <span>t/m</span>
          <input type="date" name="to" defaultValue={period.to} className={input} aria-label="Tot en met" />
        </label>
      </div>
    </fieldset>
  );
}
