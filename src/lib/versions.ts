/**
 * Korte uitleg per versie voor de beheerder (pagina Versies in het beheer).
 * Nieuwste bovenaan. Schrijf in gewone taal wat er voor de gebruiker verandert;
 * technische details horen in CHANGELOG.md.
 */
export type VersionNote = { version: string; date: string; items: string[] };

export const VERSIONS: VersionNote[] = [
  {
    version: "0.5.1",
    date: "2026-12-04",
    items: ["Opgelost: een rapport kon de melding \"The refresh token is invalid\" geven als de aanmelding bij Teamleader net verlopen was. Het portaal vernieuwt die aanmelding nu netjes één keer."],
  },
  {
    version: "0.5.0",
    date: "2026-12-04",
    items: [
      "Nieuw rapport \"Medewerker overzicht\": kies een medewerker (of alle), een project (of alle projecten) en een periode. Je ziet de uren per project en taak, en daaronder één tabel met het materiaal per project en taak. Ook als PDF.",
      "Materiaal dat via de zuil op een taak is geboekt staat bij die taak. Materiaal dat rechtstreeks in Teamleader op het project is gezet staat er ook in, met de vermelding \"Op project geboekt\".",
      "De uren komen uit Teamleader. Welke taak en welke medewerker bij materiaal horen weet alleen het portaal, van de boekingen op de zuil.",
      "De bron-badge bij een rapport laat nu ook zien als gegevens uit Teamleader én het portaal komen.",
    ],
  },
  {
    version: "0.4.1",
    date: "2026-12-01",
    items: ["PDF-rapport: onderaan staat nu de bedrijfsnaam (CoachWorkz) in plaats van \"Staging\". De naam is aan te passen bij Instellingen."],
  },
  {
    version: "0.4.0",
    date: "2026-12-01",
    items: [
      "Nieuw: Rapportage. Eerste rapport is \"Uren en materialen per periode\": kies een project en een week, maand of eigen periode en zie de uren per taak en medewerker en het verbruikte materiaal met prijzen.",
      "Elk rapport is als PDF te exporteren in de huisstijl van CoachWorkz, om naar de klant te sturen.",
      "Overzicht is nu een startpagina met tegels naar Boekingen, Rapportage, Zuilen, Instellingen en Teamleader. Bij Teamleader zie je direct of alles bij is.",
      "De naam van een zuil is achteraf aan te passen.",
      "De zuil past zich beter aan op een tablet: knoppen vallen niet meer buiten beeld op lagere schermen.",
      "Bij \"Artikelen nu synchroniseren\" zie je dat het portaal bezig is.",
      "Het adres zonder /kiosk of /admin toont nu een korte infopagina in plaats van de zuil.",
      "Nieuw: deze pagina Versies.",
    ],
  },
  {
    version: "0.3.0",
    date: "2026-11-03",
    items: [
      "De zuil toont alleen nog projecten met open taken die aan de medewerker (of zijn team) zijn toegewezen. Via Instellingen kun je ook binnen een project alleen de eigen taken tonen.",
      "De artikellijst wordt bij elke materiaalstap vers opgehaald.",
    ],
  },
  {
    version: "0.2.2",
    date: "2026-11-02",
    items: ["Het beheer heeft de huisstijl van CoachWorkz gekregen."],
  },
  {
    version: "0.2.1",
    date: "2026-11-02",
    items: ["Nieuwe pagina Account: e-mailadres en wachtwoord van de beheerder wijzigen."],
  },
  {
    version: "0.2.0",
    date: "2026-11-02",
    items: [
      "Zuil: vaste balk onderaan met Terug en Verder, en de knop \"Bevestigen + nog meer uren\".",
      "Zuil: vaste zuil-URL met sleutel, zodat de koppeling blijft als de browser zijn gegevens wist.",
      "Zuil: schaalt mee met het scherm, ook staand.",
      "Artikelen filteren op een eigen veld uit Teamleader (bijvoorbeeld Bedrijfsentiteit = Coachworkz).",
      "Foto-upload-link per medewerker, op de zuil getoond als QR-code.",
    ],
  },
  {
    version: "0.1.0",
    date: "2026-11-02",
    items: ["Eerste versie: zuil om uren en materiaal te boeken, beheeromgeving en koppeling met Teamleader Focus."],
  },
];
