# Wat klaar is en wat nog moet

Bijgewerkt op 2027-01-02. Wat alleen Geoff kan, staat in `TURTLE-STAPPEN.md`.

## Klaar

- **De naam:** Protecturtle, met Nitro en logo A (Geoff, 2026-12-29). Overal omgezet: app, twee talen, website, winkelpagina, tekeningen en de vaste code. De knop
  heet nog steeds turtle mode. Alleen de map op GitHub en het project op expo.dev hebben de oude naam; dat ziet niemand.
- **De app**, in het Nederlands en Engels: afspraak, schild, spel, race, week, widgets, start, Premium, privacy en voorwaarden.
- **Los van ScreenLimit:** eigen naam (Protecturtle, `app.protecturtle`), eigen Expo-project met eigen sleutels, eigen teksten en beelden.
- **Voor jongeren:** vanaf 16, Nitro, "Traag wint.", 18+ in plaats van het grovere woord, je race delen als plaatje.
- **Testapp 3** (`Protecturtle-Test-3.apk`, 2027-01-02), met de gratis maand, de prijzen, de konijnenholen en de achterdeur erin. Kopen kost er niets. Hij gaat zo over
  Protecturtle Test 1 heen; de oude "Turtle Mode Test" moet er eerst af.
- **Konijnenholen en de achterdeur** (2026-12-30, Geoff: "Die websites blokkeren moet anders het moet voor jongeren zijn.. kom met iets wat met deze nieuwe app klopt.").
  Geen lijst met websites meer, maar een strand met de holen van Hugo: tik erop en Nitro gaat erop zitten. Met de achterdeur dicht telt tiktok.com mee met TikTok. Alles
  is omgezet: app, privacytekst, website, winkeltekst, de antwoorden voor Google en twee nieuwe series filmpjes in het marketingplan.
- **Winkelpagina:** teksten in twee talen (`store/LISTING.md`) en acht plaatjes die samen één strand zijn, met banner en icoon (`store/pictures`).
- **Marketingplan** (`docs/MARKETING.md`) en de tekeningen ervoor (`marketing/kit.js`, met een niet-onder-de-indruk-Nitro).
- **Website** (`site/`, 2026-12-29): Nederlands en Engels, met een schild dat je kunt uitproberen, privacy, voorwaarden en `/key` voor de sleutel van een
  vriend. Geen cookies, geen metingen. Staat nog **niet online**: dat wacht op het domein.

- **De eerste drie filmpjes** (2026-12-29): Nitro, nacht en race, in twee talen, 10 tot 13 seconden, met eigen geluid. `marketing/clips.js` maakt ze opnieuw. Nog nergens
  geplaatst.
- **`TURTLE-STAPPEN.md`** is uitgeschreven, en `store/GOOGLE-PLAY.md` heeft voor elke vraag van Google het antwoord klaar.
- **De betaaldienst** hoort pas iets van de app als het scherm met de prijzen opengaat, of als je iets kocht. Tot 2026-12-29 vroeg de app het bij elke start, en dat klopte
  niet met de privacytekst. In de testapps speelde dat niet: daar staat betalen uit.

- **De prijzen en de gratis maand** (2026-12-29, na het onderzoek naar de doelgroep). De eerste maand zijn al je apps gratis, in de app zelf en zonder betaalgegevens.
  Daarna blijft één app gratis, en betaal je één keer € 24,99 of € 2,99 per maand. Overal omgezet: app, voorwaarden, privacytekst, website, winkeltekst en de antwoorden voor
  Google. Het onderzoek zelf staat in het Prijsplan, dat alleen Geoff kan openen (niet hier, want deze map is openbaar).

## Nu, door Claude

- [ ] **De sleutel voor de echte app** (`app.protecturtle`) maken bij Expo, vóór de eerste bouw voor Google Play.
- [ ] **Vóór de echte versie:** de testknoppen eruit (`src/simple/`, `src/deal/TestCard.tsx`), en `WEBSITE`, `CONTACT_EMAIL` en `APP_DOWNLOAD_URL` invullen in
  `src/config/contact.ts`.
- [ ] **Ook vóór de echte versie:** rechten die pakketten meebrengen en die wij niet gebruiken eruit halen (`blockedPermissions` in `app.config.ts`), zoals "install
  referrer". We meten niemand, dus dat moet ook aan de lijst met rechten te zien zijn.

- [ ] **Andere browsers.** De konijnenholen en de achterdeur werken in Chrome, Samsung Internet, Firefox, Brave en Edge. Opera GX en DuckDuckGo nog niet; vooral Opera GX is
  onder gamers bekend. Eerst op een echte telefoon kijken hoe hun adresbalk heet.

## Keuzes voor Geoff

- **Racen tegen echte mensen, met een ranglijst** (Geoff vroeg het op 2026-12-30). Het kan, en het past: jongeren willen het samen doen. Wat er dan verandert, wat het kost en
  het voorstel staan in `TURTLE.md`, onder Later. Nog niets gebouwd: er gaat dan voor het eerst iets van de telefoon af, dus eerst een ja.
- **Vanaf welke leeftijd, en ouders die hem voor hun kind kopen** (Geoff vroeg het op 2026-12-30). Nu is de app vanaf 16. Wat er bij een lagere leeftijd verandert en hoe
  ouders kunnen kopen, staat met een advies in het Prijsplan, dat alleen Geoff kan openen. In de app is er niets voor veranderd.
- **De prijzen opnieuw bekijken:** na de antwoorden van de tien jongeren (stap 4), na de eerste duizend downloads, en eind 2027. iDEAL gaat dan over in Wero, en
  daarmee moeten ook abonnementen kunnen. Nu werkt iDEAL in Google Play alleen als je één keer betaalt.
- **Een iPhone-versie.** Veel jongeren hebben een iPhone. Pas als dit aanslaat op Android.

## Nagekeken

- 622 tests, 34 wandelingen door de app met 224 controles, en 84 schermen op drie telefoonmaten in twee talen: alles goed (2027-01-02). Ook 1200 willekeurige dagen op een
  nagemaakte telefoon, met schilden op de website van een app en met schermen die Android zomaar weggooit.
- Op een nagemaakt Android 14, met de nieuwe naam: start, ademen, openen, het balkje naast de klok, het schild dat na 3 minuten vanzelf komt (de teller stond op 180,0
  seconden), weglopen met +5 schelpen, en de race. Na een update staat de bewaking er vanzelf weer, met alle cijfers.
- Op datzelfde Android met een echte Chrome, zonder internet (2026-12-30): een konijnenhol, de achterdeur en een goksite. Het schild komt, de minuten op tiktok.com tellen mee met TikTok, en op
  een andere site staan ze stil. Nitro komt ook als Android de app had gesloten, en als je hem van je scherm veegt. Voor apps ook zonder "Zie welke app opent".
- Daar gevonden en gerepareerd: na zo'n afsluiting kwam Nitro wel, maar met Vandaag erop in plaats van het schild. In `TURTLE.md` onder Nagekeken staat hoe dat kwam.
- Ook daar gevonden en gerepareerd (2027-01-02): het toetsenbord viel over "Iets van jezelf" heen, en de eerste tik op de plus deed alleen het toetsenbord weg. En wie even
  wegging om een vriend om de sleutel te vragen, kreeg bij terugkomst geen toetsenbord meer. De sleutel kun je nu ook plakken. Wordt het toetsenbord
  hoger terwijl het al open is (iemand zoekt een emoji), dan schuift het tekstvak mee. Een test kijkt elk tekstvak na.
- Ook opgelost (2027-01-02): zolang Android je schermtijd nog las, zei Week even "Bijna", ook als je al uren terug had.
- Eerder gevonden en gerepareerd: op een heel drukke telefoon loopt Androids eigen logboek achter. De app dacht dan dat je op je beginscherm was en haalde het schild weg.
- **Nog niet:** een echte telefoon, Android 15 of 16, een echte aankoop, en de konijnenholen in Samsung Internet en Firefox.

## Handig om te weten

- `tools/preview/README.md`: de hele app in een browser, met een wandeling en drie telefoonmaten.
- `tools/android/`: een echt Android 14 op de computer, zonder telefoon. Langzaam, maar het vindt fouten die een browser niet ziet.
- `marketing/screens.js` fotografeert de app, `store/build.js` maakt er winkelplaatjes van.
- `tools/texts-rename.py` hernoemt een tekst in de code en in het Nederlands tegelijk; `tools/texts-list.py` laat alle teksten van een scherm zien.
- Bouwen: `scripts/build-local.sh --proef app.apk`. Het Expo-token zit in de omgeving (`EXPO_TOKEN=proxy-injected`); toon of bewaar nooit een sleutel.
