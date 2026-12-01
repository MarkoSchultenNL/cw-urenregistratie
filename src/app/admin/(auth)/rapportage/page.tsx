import Link from "next/link";
import { eq } from "drizzle-orm";
import { getAdminSession } from "@/lib/auth";
import { db, schema } from "@/lib/db";
import { isMock } from "@/lib/teamleader/client";
import { Card, Notice, PageTitle } from "@/components/admin/ui";

/**
 * Rapporten op basis van Teamleader-gegevens (niet alleen de boekingen van de zuil).
 * Nieuw rapport: maak een pagina in rapportage/<slug>/page.tsx en zet het hier in de lijst.
 */
const reports: { slug: string; title: string; description: string }[] = [
  {
    slug: "uren-materiaal",
    title: "Uren en materialen per periode",
    description: "Per project: geboekte uren per taak en medewerker, en verbruikt materiaal met prijzen. Met PDF voor de klant.",
  },
];

export default async function ReportsPage() {
  const { tenantId } = (await getAdminSession())!;
  const conn = db.select().from(schema.teamleaderConnections).where(eq(schema.teamleaderConnections.tenantId, tenantId)).get();
  const connected = isMock() || !!conn;

  return (
    <>
      <PageTitle>Rapportage</PageTitle>
      {!connected && (
        <Notice kind="error">
          Teamleader is niet gekoppeld. Rapporten halen hun gegevens uit Teamleader; koppel eerst via <Link href="/admin/teamleader" className="underline">Teamleader</Link>.
        </Notice>
      )}
      {reports.length === 0 ? (
        <Card className="max-w-2xl">
          <p className="text-slate-600">Er zijn nog geen rapporten. Hier komen rapporten op basis van de gegevens in Teamleader.</p>
        </Card>
      ) : (
        <div className="grid max-w-5xl grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {reports.map((r) => (
            <Link key={r.slug} href={`/admin/rapportage/${r.slug}`} className="block">
              <Card className="h-full hover:bg-cw-accent-soft">
                <h2 className="font-semibold text-cw-dark">{r.title}</h2>
                <p className="mt-1 text-sm text-slate-600">{r.description}</p>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
