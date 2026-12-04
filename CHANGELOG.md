# Changelog

Versienummer staat in `package.json` ("version") en wordt rechtsonder getoond in beheer en zuil. Verhoog het bij elke uitrol (patch voor fixes, minor voor nieuwe functies).

## 0.5.1 — 2026-12-04
- Teamleader: gelijktijdige aanroepen verversen het token nog maar één keer (voorkomt "The refresh token is invalid / Token has been revoked" bij rapporten en op de zuil); duidelijke melding als de koppeling echt verlopen is

## 0.5.0 — 2026-12-04
- Rapport "Medewerker overzicht": filter op medewerker (of alle), project (of alle) en periode; uren per medewerker per project en taak (Teamleader); één tabel materiaal per project en taak met zuil-boekingen (portaal) én materiaal dat rechtstreeks in Teamleader op het project staat ("Op project geboekt"); PDF-export
- Bron-badge kan meerdere bronnen tonen ("Teamleader en Portaal")
- PDF-opmaak gedeeld in `src/lib/reports/pdf-base.ts`

## 0.4.1 — 2026-12-01
- PDF-rapport: voettekst toont de bedrijfsnaam uit Instellingen (standaard "CoachWorkz") in plaats van de interne omgevingsnaam

## 0.4.0 — 2026-12-01
- Beheer: menu-item Rapportage met rapporten op basis van Teamleader
- Rapport "Uren en materialen per periode": filter op project en periode (week, maand of van/tot), uren per taak en medewerker, materialen met eenheidsprijs en totaal
- PDF-export van het rapport in de CoachWorkz-huisstijl (voor de klant)
- Rapporttegels tonen de bron (Teamleader of portaal)
- Beheer: Overzicht is een startpagina met tegels (Boekingen, Rapportage, Zuilen, Instellingen, Teamleader met status) in plaats van de laatste boekingen
- Beheer: zuilnaam aanpasbaar; pagina Versies (`src/lib/versions.ts`, bij elke versie bijwerken); draaiend icoon bij artikelen synchroniseren
- Het kale adres (`/`) toont een korte infopagina in plaats van door te sturen naar de zuil
- Zuil: schaal houdt nu ook rekening met de schermhoogte (tablets); een vaste schaal uit het beheer wordt op kleinere schermen begrensd
- Ontwikkelen: `start-dev.cmd` installeert zonder compileren (geen Visual Studio nodig) en herstelt een halve installatie; zuil lokaal bereikbaar vanaf een tablet in hetzelfde netwerk

## 0.3.0 — 2026-11-03
- Zuil: alleen projecten met open taken die aan de medewerker (of zijn team) zijn toegewezen; optioneel ook alleen eigen taken (instelbaar)
- Teamleader: teams per medewerker worden meegenomen bij het ophalen

## 0.2.2 — 2026-11-02
- Beheer: subtiele CoachWorkz-huisstijl (donkere zijbalk met logo, gouden accenten, Alegreya Sans koppen)

## 0.2.1 — 2026-11-02
- Beheer: pagina Account (e-mailadres en wachtwoord van de beheerder wijzigen)

## 0.2.0 — 2026-11-02
- Zuil: vaste actiebalk onderaan met Terug/Verder op elk invoerscherm
- Zuil: "Bevestigen + nog meer uren" → direct door naar projectkeuze voor dezelfde medewerker
- Zuil: CoachWorkz-logo op elk scherm, versienummer rechtsonder
- Zuil: vaste zuil-URL met sleutel (`/kiosk?k=…`) zodat de koppeling een browser-reset overleeft
- Zuil: automatische schaling (liggend 1280 / staand 720 basis), portret-indeling
- Beheer: artikelfilter op custom field (bv. Bedrijfsentiteit = Coachworkz) met lokale artikelcache
- Beheer: foto-upload-link per medewerker, QR-stap op de zuil
- Beheer: versienummer rechtsonder

## 0.1.0 — 2026-11-02
- Eerste versie: zuil, beheer, Teamleader-koppeling, Docker/Caddy-deploy
