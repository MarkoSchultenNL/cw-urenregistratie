import Link from "next/link";
import { eq } from "drizzle-orm";
import { getAdminSession } from "@/lib/auth";
import { db, schema } from "@/lib/db";
import { isMock } from "@/lib/teamleader/client";
import { Card, Notice, PageTitle, SourceBadge } from "@/components/admin/ui";
import { REPORTS } from "@/lib/reports";

export default async function ReportsPage() {
  const { tenantId } = (await getAdminSession())!;
  const conn = db.select().from(schema.teamleaderConnections).where(eq(schema.teamleaderConnections.tenantId, tenantId)).get();
  const connected = isMock() || !!conn;

  return (
    <>
      <PageTitle>Rapportage</PageTitle>
      {!connected && (
        <Notice kind="error">
          Teamleader is niet gekoppeld. Rapporten met de bron Teamleader werken dan niet; koppel eerst via <Link href="/admin/teamleader" className="underline">Teamleader</Link>.
        </Notice>
      )}
      {REPORTS.length === 0 ? (
        <Card className="max-w-2xl">
          <p className="text-slate-600">Er zijn nog geen rapporten.</p>
        </Card>
      ) : (
        <div className="grid max-w-5xl grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {REPORTS.map((r) => (
            <Link key={r.slug} href={`/admin/rapportage/${r.slug}`} className="block">
              <Card className="h-full hover:bg-cw-accent-soft">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="font-semibold text-cw-dark">{r.title}</h2>
                  <SourceBadge sources={r.sources} />
                </div>
                <p className="mt-1 text-sm text-slate-600">{r.description}</p>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
