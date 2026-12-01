import Link from "next/link";
import type { ReactNode } from "react";
import { and, eq, gte, sql } from "drizzle-orm";
import { getAdminSession } from "@/lib/auth";
import { db, schema } from "@/lib/db";
import { dateStr } from "@/lib/dates";
import { Card, PageTitle, fmtDateTime, fmtMin } from "@/components/admin/ui";
import { isMock } from "@/lib/teamleader/client";
import { getSettings } from "@/lib/settings";
import { REPORTS } from "@/lib/reports";

function Tile({ href, title, children, badge }: { href: string; title: string; children: ReactNode; badge?: ReactNode }) {
  return (
    <Link href={href} className="group block">
      <Card className="h-full transition group-hover:bg-cw-accent-soft">
        <div className="flex items-start justify-between gap-3">
          <h2 className="font-cw text-xl font-medium text-cw-dark">{title}</h2>
          {badge}
        </div>
        <div className="mt-2 space-y-0.5 text-sm text-slate-600">{children}</div>
        <p className="mt-3 text-sm font-semibold text-cw-accent-dark">Openen ›</p>
      </Card>
    </Link>
  );
}

function Pill({ kind, children }: { kind: "ok" | "warn" | "error"; children: ReactNode }) {
  const c = { ok: "bg-emerald-100 text-emerald-800", warn: "bg-amber-100 text-amber-800", error: "bg-rose-100 text-rose-800" }[kind];
  return <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${c}`}>{children}</span>;
}

export default async function Dashboard() {
  const { tenantId } = (await getAdminSession())!;
  const today = dateStr();
  const weekAgo = dateStr(7);
  const te = schema.timeEntries;

  const [todayStats] = db
    .select({ n: sql<number>`count(*)`, min: sql<number>`coalesce(sum(${te.minutes}),0)` })
    .from(te)
    .where(and(eq(te.tenantId, tenantId), eq(te.date, today)))
    .all();
  const [weekStats] = db
    .select({ n: sql<number>`count(*)`, min: sql<number>`coalesce(sum(${te.minutes}),0)` })
    .from(te)
    .where(and(eq(te.tenantId, tenantId), gte(te.date, weekAgo)))
    .all();
  const [openStats] = db
    .select({ n: sql<number>`count(*)` })
    .from(te)
    .where(and(eq(te.tenantId, tenantId), sql`${te.status} != 'synced'`))
    .all();
  const open = Number(openStats.n);

  const devices = db.select().from(schema.devices).where(eq(schema.devices.tenantId, tenantId)).all();
  const paired = devices.filter((d) => d.pairedAt).length;
  const lastSeen = devices.map((d) => d.lastSeenAt).filter((x): x is string => !!x).sort().at(-1) ?? null;

  const conn = db.select().from(schema.teamleaderConnections).where(eq(schema.teamleaderConnections.tenantId, tenantId)).get();
  const connected = isMock() || !!conn;
  const productsSyncedAt = getSettings(tenantId).productsSyncedAt || null;

  return (
    <>
      <PageTitle>Overzicht</PageTitle>
      <div className="grid max-w-6xl grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        <Tile href={open > 0 ? "/admin/boekingen?status=open" : "/admin/boekingen"} title="Boekingen" badge={open > 0 ? <Pill kind="warn">{open} nog niet in Teamleader</Pill> : undefined}>
          <p>
            Vandaag {fmtMin(Number(todayStats.min))} uur in {todayStats.n} {Number(todayStats.n) === 1 ? "boeking" : "boekingen"}
          </p>
          <p>
            Laatste 7 dagen {fmtMin(Number(weekStats.min))} uur in {weekStats.n} {Number(weekStats.n) === 1 ? "boeking" : "boekingen"}
          </p>
        </Tile>

        <Tile href="/admin/rapportage" title="Rapportage">
          <p>
            {REPORTS.length} {REPORTS.length === 1 ? "rapport" : "rapporten"}, met PDF-export voor de klant
          </p>
        </Tile>

        <Tile href="/admin/zuilen" title="Zuilen" badge={devices.length > 0 && paired < devices.length ? <Pill kind="warn">{devices.length - paired} wacht op koppeling</Pill> : undefined}>
          <p>{devices.length === 0 ? "Nog geen zuilen" : `${devices.length} ${devices.length === 1 ? "zuil" : "zuilen"}, ${paired} gekoppeld`}</p>
          {lastSeen && <p>Laatst gezien {fmtDateTime(lastSeen)}</p>}
        </Tile>

        <Tile href="/admin/instellingen" title="Instellingen">
          <p>Zuil, artikelen en boeken naar Teamleader</p>
        </Tile>

        <Tile
          href="/admin/teamleader"
          title="Teamleader"
          badge={!connected ? <Pill kind="error">Niet gekoppeld</Pill> : open > 0 ? <Pill kind="warn">Niet bij</Pill> : <Pill kind="ok">Bij</Pill>}
        >
          {!connected ? (
            <p>De zuil kan niet boeken tot Teamleader gekoppeld is.</p>
          ) : (
            <>
              <p>{isMock() ? "Testmodus (nepdata)" : "Gekoppeld"}</p>
              <p>{open > 0 ? `${open} ${open === 1 ? "boeking staat" : "boekingen staan"} nog niet in Teamleader` : "Alle boekingen staan in Teamleader"}</p>
              <p>Artikelen gesynchroniseerd: {productsSyncedAt ? fmtDateTime(productsSyncedAt) : "nog nooit"}</p>
            </>
          )}
        </Tile>
      </div>
    </>
  );
}
