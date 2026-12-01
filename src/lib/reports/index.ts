/**
 * Lijst van rapporten in het beheer. Nieuw rapport: maak een pagina in
 * app/admin/(auth)/rapportage/<slug>/page.tsx en zet het hier in de lijst.
 * `source` = waar de gegevens vandaan komen: uit Teamleader of uit het portaal zelf
 * (de boekingen die via de zuil zijn gedaan).
 */
export type ReportSource = "teamleader" | "portal";
export type ReportDef = { slug: string; title: string; description: string; source: ReportSource };

export const REPORTS: ReportDef[] = [
  {
    slug: "uren-materiaal",
    title: "Uren en materialen per periode",
    description: "Per project: geboekte uren per taak en medewerker, en verbruikt materiaal met prijzen. Met PDF voor de klant.",
    source: "teamleader",
  },
];

export const SOURCE_LABEL: Record<ReportSource, string> = { teamleader: "Teamleader", portal: "Portaal" };
