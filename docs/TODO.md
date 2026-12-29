# Wat klaar is en wat nog moet

Bijgewerkt op 2026-12-29. Wat alleen Geoff kan, staat in `TURTLE-STAPPEN.md`.

## Klaar

- **De naam:** Protecturtle, met Nitro en logo A (Geoff, 2026-12-29). Overal omgezet: app, twee talen, website, winkelpagina, tekeningen en de vaste code. De knop
  heet nog steeds turtle mode. Alleen de map op GitHub en het project op expo.dev hebben de oude naam; dat ziet niemand.
- **De app**, in het Nederlands en Engels: afspraak, schild, spel, race, week, widgets, start, Premium, privacy en voorwaarden.
- **Los van ScreenLimit:** eigen naam (Protecturtle, `app.protecturtle`), eigen Expo-project met eigen sleutels, eigen teksten en beelden.
- **Voor jongeren:** vanaf 16, Nitro, "Traag wint.", 18+ in plaats van het grovere woord, je race delen als plaatje.
- **Testapp met de nieuwe naam** (`Protecturtle-Test-1.apk`, 2026-12-29), met een eigen sleutel. De oude "Turtle Mode Test" moet er eerst af.
- **Winkelpagina:** teksten in twee talen (`store/LISTING.md`) en acht plaatjes die samen één strand zijn, met banner en icoon (`store/pictures`).
- **Marketingplan** (`docs/MARKETING.md`) en de tekeningen ervoor (`marketing/kit.js`, met een niet-onder-de-indruk-Nitro).
- **Website** (`site/`, 2026-12-29): Nederlands en Engels, met een schild dat je kunt uitproberen, privacy, voorwaarden en `/key` voor de sleutel van een
  vriend. Geen cookies, geen metingen. Staat nog **niet online**: dat wacht op het domein.

- **De eerste drie filmpjes** (2026-12-29): Nitro, nacht en race, in twee talen, 10 tot 13 seconden, met eigen geluid. `marketing/clips.js` maakt ze opnieuw. Nog nergens
  geplaatst.
- **`TURTLE-STAPPEN.md`** is uitgeschreven, en `store/GOOGLE-PLAY.md` heeft voor elke vraag van Google het antwoord klaar.
- **De betaaldienst** hoort pas iets van de app als het scherm met de prijzen opengaat, of als je iets kocht. Tot 2026-12-29 vroeg de app het bij elke start, en dat klopte
  niet met de privacytekst. In de testapps speelde dat niet: daar staat betalen uit.

## Nu, door Claude

- [ ] **De sleutel voor de echte app** (`app.protecturtle`) maken bij Expo, vóór de eerste bouw voor Google Play.
- [ ] **Vóór de echte versie:** de testknoppen eruit (`src/simple/`, `src/deal/TestCard.tsx`), en `WEBSITE`, `CONTACT_EMAIL` en `APP_DOWNLOAD_URL` invullen in
  `src/config/contact.ts`.
- [ ] **Ook vóór de echte versie:** rechten die pakketten meebrengen en die wij niet gebruiken eruit halen (`blockedPermissions` in `app.config.ts`), zoals "install
  referrer". We meten niemand, dus dat moet ook aan de lijst met rechten te zien zijn.

## Keuzes voor Geoff

- **De prijs.** In de code staan die van ScreenLimit: € 39,99 per jaar, € 6,99 per maand, € 59,99 voor altijd. Voor deze groep is dat veel. Het onderzoek en het advies
  staan in het Prijsplan, een document dat alleen Geoff kan openen (niet hier, want deze map is openbaar). Na zijn ja veranderen: `src/config/billing.ts`, de gratis maand
  (`src/lib/trial.ts`), het prijsscherm, `src/data/legal.json`, `store/GOOGLE-PLAY.md`, `docs/TURTLE.md` en de stappenlijst.
- **Racen tegen vrienden.** De sterkste volgende stap, want jongeren willen het samen doen. Daarvoor gaat er voor het eerst iets van de telefoon af (een bijnaam en je schelpen,
  nooit je apps), dus eerst een ja.
- **De einddatum** van het aanbod "Voor altijd". Nu staat er een voorbeeld: 31 maart 2027. In het prijsplan vervalt hij.
- **Een iPhone-versie.** Veel jongeren hebben een iPhone. Pas als dit aanslaat op Android.

## Nagekeken

- 558 tests, 27 wandelingen door de app met 166 controles, en 65 schermen op drie telefoonmaten in twee talen: alles goed (2026-12-29).
- Op een nagemaakt Android 14, met de nieuwe naam: start, ademen, openen, het balkje naast de klok, het schild dat na 3 minuten vanzelf komt (de teller stond op 180,0
  seconden), weglopen met +5 schelpen, en de race. Na een update staat de bewaking er vanzelf weer, met alle cijfers.
- Daar gevonden en gerepareerd: op een heel drukke telefoon loopt Androids eigen logboek achter. De app dacht dan dat je op je beginscherm was en haalde het schild weg.
- **Nog niet:** een echte telefoon, Android 15 of 16, en een echte aankoop.

## Handig om te weten

- `tools/preview/README.md`: de hele app in een browser, met een wandeling en drie telefoonmaten.
- `tools/android/`: een echt Android 14 op de computer, zonder telefoon. Langzaam, maar het vindt fouten die een browser niet ziet.
- `marketing/screens.js` fotografeert de app, `store/build.js` maakt er winkelplaatjes van.
- `tools/texts-rename.py` hernoemt een tekst in de code en in het Nederlands tegelijk; `tools/texts-list.py` laat alle teksten van een scherm zien.
- Bouwen: `scripts/build-local.sh --proef app.apk`. Het Expo-token zit in de omgeving (`EXPO_TOKEN=proxy-injected`); toon of bewaar nooit een sleutel.
