/**
 * Lijst van rapporten in het beheer. Nieuw rapport: maak een pagina in
 * app/admin/(auth)/rapportage/<slug>/page.tsx en zet het hier in de lijst.
 * `sources` = waar de gegevens vandaan komen: uit Teamleader, uit het portaal zelf
 * (de boekingen die via de zuil zijn gedaan), of allebei.
 */
export type ReportSource = "teamleader" | "portal";
export type ReportDef = { slug: string; title: string; description: string; sources: ReportSource[] };

export const REPORTS: ReportDef[] = [
  {
    slug: "uren-materiaal",
    title: "Uren en materialen per periode",
    description: "Per project: geboekte uren per taak en medewerker, en verbruikt materiaal met prijzen. Met PDF voor de klant.",
    sources: ["teamleader"],
  },
  {
    slug: "medewerker-overzicht",
    title: "Medewerker overzicht",
    description: "Uren per medewerker, gegroepeerd per project en taak, en het materiaal per project en taak: via de zuil geboekt én rechtstreeks op het project. Met PDF voor intern gebruik.",
    sources: ["teamleader", "portal"],
  },
];

export const SOURCE_LABEL: Record<ReportSource, string> = { teamleader: "Teamleader", portal: "Portaal" };
/** "Teamleader", "Portaal" of "Teamleader en Portaal" */
export const sourcesLabel = (sources: ReportSource[]) => sources.map((s) => SOURCE_LABEL[s]).join(" en ");
