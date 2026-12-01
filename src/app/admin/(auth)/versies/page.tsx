import { Card, PageTitle } from "@/components/admin/ui";
import { VERSIONS } from "@/lib/versions";

const fmt = (d: string) => new Date(d + "T00:00:00Z").toLocaleDateString("nl-NL", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" });

export default function VersionsPage() {
  const current = process.env.NEXT_PUBLIC_APP_VERSION;
  return (
    <>
      <PageTitle>Versies</PageTitle>
      <p className="-mt-3 mb-5 text-sm text-slate-600">Wat er per versie is vernieuwd. De versie die nu draait staat rechtsonder in beeld.</p>
      <div className="max-w-3xl space-y-4">
        {VERSIONS.map((v) => (
          <Card key={v.version}>
            <div className="mb-2 flex items-baseline gap-3">
              <h2 className="font-cw text-xl font-medium text-cw-dark">Versie {v.version}</h2>
              {v.version === current && <span className="rounded-full bg-cw-accent-soft px-2 py-0.5 text-xs font-medium text-cw-accent-dark">draait nu</span>}
              <span className="ml-auto text-sm text-slate-500">{fmt(v.date)}</span>
            </div>
            <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">
              {v.items.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </Card>
        ))}
      </div>
    </>
  );
}
