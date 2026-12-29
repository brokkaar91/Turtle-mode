# Wat klaar is en wat nog moet

Bijgewerkt op 2026-12-29. Wat alleen Geoff kan, staat in `TURTLE-STAPPEN.md`.

## Klaar

- **De app**, in het Nederlands en Engels: afspraak, schild, spel, race, week, widgets, start, Premium, privacy en voorwaarden.
- **Los van ScreenLimit:** eigen naam (`app.turtlemode`), eigen Expo-project met eigen sleutels, eigen teksten en beelden.
- **Voor jongeren:** vanaf 16, Nitro, "Traag wint.", 18+ in plaats van het grovere woord, je race delen als plaatje.
- **Testapp 2** (`Turtle-Mode-Test-2.apk`) is op 2026-12-29 naar Geoff gestuurd.
- **Winkelpagina:** teksten in twee talen (`store/LISTING.md`) en acht plaatjes die samen één strand zijn, met een banner (`store/pictures`).
- **Marketingplan** (`docs/MARKETING.md`) en de tekeningen ervoor (`marketing/kit.js`, met een niet-onder-de-indruk-Nitro).

## Nu, door Claude

- [ ] **Icoon voor de winkel:** 512 × 512, uit `assets/icon.png`, naar `store/pictures/icon.png`.
- [ ] **Website** in `site/`: één speelse pagina in het Nederlands en Engels, met privacy en voorwaarden uit `src/data/legal.json`, en een pagina `/key` voor de
  sleutel van een vriend (zie `keyLink` in `src/lib/siteGuard.ts`). Geen cookies, geen metingen, geen wachtlijst zonder ja van Geoff. Eerst laten zien als privépagina; online
  pas als hij het domein heeft.
- [ ] **De eerste drie filmpjes** (`docs/MARKETING.md`), 1080 × 1920, in twee talen, getekend met `marketing/kit.js` en gemaakt met Playwright en ffmpeg.
- [ ] **`TURTLE-STAPPEN.md` afmaken:** Play Console, RevenueCat, mail, sociale accounts, precies waar je tikt.
- [ ] **Vóór de echte versie:** de testknoppen eruit (`src/simple/`, `src/deal/TestCard.tsx`), en `WEBSITE`, `CONTACT_EMAIL` en `APP_DOWNLOAD_URL` invullen in
  `src/config/contact.ts`.

## Keuzes voor Geoff

- **De prijs.** In de code staan die van ScreenLimit: € 39,99 per jaar, € 6,99 per maand, € 59,99 voor altijd. Voor deze groep is dat veel. Advies: ongeveer € 19,99 per
  jaar.
- **Racen tegen vrienden.** De sterkste volgende stap, want jongeren willen het samen doen. Daarvoor gaat er voor het eerst iets van de telefoon af (een bijnaam en je schelpen,
  nooit je apps), dus eerst een ja.
- **De einddatum** van het aanbod "Voor altijd". Nu staat er een voorbeeld: 31 maart 2027.
- **Een iPhone-versie.** Veel jongeren hebben een iPhone. Pas als dit aanslaat op Android.

## Nagekeken

- 550 tests, 27 wandelingen door de app met 166 controles, en 65 schermen op drie telefoonmaten in twee talen: alles goed (2026-12-29).
- Op een nagemaakt Android 14, na het nieuwe adres en de nieuwe namen in de code: start, schild, balkje naast de klok en de teller werken.
- **Nog niet:** een echte telefoon, en Android 15 of 16.

## Handig om te weten

- `tools/preview/README.md`: de hele app in een browser, met een wandeling en drie telefoonmaten.
- `tools/android/`: een echt Android 14 op de computer, zonder telefoon. Langzaam, maar het vindt fouten die een browser niet ziet.
- `marketing/screens.js` fotografeert de app, `store/build.js` maakt er winkelplaatjes van.
- `tools/texts-rename.py` hernoemt een tekst in de code en in het Nederlands tegelijk; `tools/texts-list.py` laat alle teksten van een scherm zien.
- Bouwen: `scripts/build-local.sh --proef app.apk`. Het Expo-token zit in de omgeving (`EXPO_TOKEN=proxy-injected`); toon of bewaar nooit een sleutel.
