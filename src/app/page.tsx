import Link from "next/link";

export const metadata = { title: "Urenregistratie CoachWorkz" };

/** Korte infopagina op het kale adres. De zuil staat op /kiosk (met sleutel), het beheer op /admin. */
export default function Home() {
  return (
    <main className="flex flex-1 items-center justify-center bg-cw-bg p-6">
      <div className="w-full max-w-md overflow-hidden rounded-md border-t-4 border-cw-accent bg-white shadow ring-1 ring-cw-line">
        <div className="bg-cw-dark px-8 py-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/coachworkz-logo.png" alt="CoachWorkz" className="h-14 w-auto" />
        </div>
        <div className="space-y-3 p-8">
          <h1 className="font-cw text-2xl font-medium text-cw-dark">Urenregistratie</h1>
          <p className="text-slate-700">Dit is de urenregistratie van CoachWorkz. Medewerkers schrijven hier hun uren en verbruikt materiaal op de zuil in de werkplaats.</p>
          <p className="text-sm text-slate-500">Deze omgeving is alleen bedoeld voor medewerkers van CoachWorkz.</p>
          <p className="pt-2 text-sm">
            <Link href="/admin" className="font-semibold text-cw-accent-dark hover:underline">
              Naar het beheer ›
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
