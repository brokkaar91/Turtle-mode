# Google Play: wat je waar invult

Hoort bij `docs/TURTLE-STAPPEN.md`. Links staat wat Google vraagt, rechts wat je invult. De Engelse teksten zijn voor de mensen van Google: kopieer ze
precies. Vraagt Google iets dat hier niet staat, vul dan niets in en stuur een screenshot.

| Wanneer | Welk deel |
|---|---|
| Stap 4, de app alleen voor jou | nog niets |
| Stap 8, vóór de testers | deel 1, 2, 3, 4 en 6 |
| Stap 10, betalen | deel 5 |
| Stap 12, na de 14 dagen | deel 7 |

De vragen komen uit de uitleg van Google zelf, gelezen op 29 december 2026 en opnieuw nagekeken op 2 januari 2027. De winkel verandert vaak, dus een knop kan net anders heten.

## 1. De winkelpagina

**Grow users → Store presence → Store listing.** Alle teksten staan in `store/LISTING.md`, de plaatjes in `store/pictures`.

| Vak | Invullen |
|---|---|
| App name, Short description, Full description | Engels uit `LISTING.md`. Voeg daarna **Dutch** toe als vertaling, en plak de Nederlandse teksten |
| App icon | `store/pictures/icon.png` |
| Feature graphic | `store/pictures/en/banner.png` (Nederlands: `nl/banner.png`) |
| Phone screenshots | `store/pictures/en/1.jpg` tot en met `8.jpg` (Nederlands: `nl/`) |
| Category | Productivity |
| Email | `hello@protecturtle.app` |
| Website | `https://protecturtle.app` |
| Phone | leeg laten |

## 2. App content

**Monitor and improve → Policy and programs → App content.** Elk onderdeel is een eigen formulier.

| Onderdeel | Antwoord |
|---|---|
| Privacy policy | `https://protecturtle.app/privacy` |
| Ads | No, my app does not contain ads |
| Sign-in details | Niets afgeschermd: er is geen account en geen wachtwoord |
| Target audience | **Ages 16-17** en **Ages 18 and over**. Niets jongers |
| Health apps | My app doesn't provide any health features |
| Financial features | Geen |
| Government apps, News | No |
| Advertising ID | No |

**Leeftijd, het lastigste punt.** Google mag een app afkeuren als de winkelpagina eruitziet alsof hij voor kinderen is, en noemt tekenfilmbeelden daarbij als voorbeeld
([uitleg](https://support.google.com/googleplay/android-developer/answer/9867159?hl=en)). Onze schildpad is getekend, dus dat kan ons gebeuren. Daarom staat overal "vanaf 16 jaar",
is er nergens een kind te zien, en gaat het over toetsweken en 02:14 uur. Keurt Google hem toch af: kies nooit alsnog "jonger dan 13", maar stuur de mail door. Dan passen we de
plaatjes aan. Vraagt het formulier of de pagina ook kinderen kan aanspreken? Stuur dan eerst een screenshot.

**Health apps.** Samen acht tellen ademen is een rem op het openen van een app, geen oefening tegen stress. Daarom "geen". Jij tekent hiervoor; twijfel je, zeg het.

### Content ratings

Mailadres `hello@protecturtle.app`. Categorie: niet "Game" en niet "Social", maar de categorie voor **alle andere apps**. Daarna:

| Gaat over | Antwoord |
|---|---|
| Geweld, angst, seks, grove taal, drank, drugs, gokken | overal No. De app kan gok- en 18+ sites **dichtzetten**, maar laat er niets van zien |
| Kunnen gebruikers elkaar berichten of foto's sturen? | No |
| Deelt de app je plek met anderen? | No |
| Kun je er iets kopen? | Yes, digitale producten (Premium). Geen willekeurige prijzen |
| Is het een browser of zoekmachine? | No |

### Data safety

| Vraag | Antwoord |
|---|---|
| Does your app collect or share any of the required user data types? | **Yes**. Alleen door de betaaldienst |
| Is all of the user data collected by your app encrypted in transit? | Yes |
| Kan iemand een account maken? | No |
| Do you provide a way for users to request that their data is deleted? | Yes (via `hello@protecturtle.app`) |

Vink daarna **precies twee** soorten aan, zoals [RevenueCat het voorschrijft](https://www.revenuecat.com/docs/platform-resources/google-platform-resources/google-plays-data-safety):

| Soort | Collected of shared | Processed ephemerally | Verplicht of niet | Waarvoor |
|---|---|---|---|---|
| Financial info → **Purchase history** | Collected | No | Required | App functionality, Analytics |
| Location → **Approximate location** (het land) | Collected | No | Required | App functionality, Analytics |

Niet aanvinken: schermtijd, geopende apps en websites. Die blijven op de telefoon, en dan telt het volgens
[Google](https://support.google.com/googleplay/android-developer/answer/10787469?hl=en) niet als verzamelen.

**Goed om te weten:** hierdoor staat er op je winkelpagina dat de app aankopen en een globale locatie verzamelt. Dat klopt, en het staat ook zo in de privacytekst. Mailt iemand dat zijn
gegevens weg moeten? Dan verwijder je die klant in RevenueCat. Zeg het tegen Claude, dan krijg je de stappen.

## 3. De toegankelijkheidsservice

Hier kijkt Google het strengst naar. De app is **geen** hulpmiddel voor mensen met een beperking, en dat zeggen we ook nergens.

| Vraag | Antwoord |
|---|---|
| Why does your app need to use the Accessibility Services API? | **App functionality**, en verder niets |
| Do you collect and/or share personal or sensitive data using the accessibility capabilities? | **No** |
| Video | link naar je video, zie hieronder |

Is er een vak voor uitleg:

```
Protecturtle is an app blocker. The user picks the apps they want to use less and sets their own limits. The accessibility service tells the app which app comes to the front, so the user's own shield can appear at that moment. It also finds the position of the clock in the status bar, to show the time that is left next to it. Only if the user chose to close websites, or the website of an app they limit, does it read the address bar of the browser, to compare it with the user's own list on the device. Addresses that are not on that list are not kept. It never reads messages or typed text, never taps, types or scrolls in other apps, and nothing it sees is stored on a server or leaves the device. The app explains this on its own screen before Android's settings open, and the user has to tick a box to agree. Every shield has a way out, and the user can switch the service off or uninstall the app at any time.
```

**De video** (één opname van je scherm, ongeveer twee minuten; zet hem op YouTube als **Unlisted**). Google wil dit zien, in deze volgorde:

1. Je opent Protecturtle voor het eerst en loopt de start door tot **Fill his shield**.
2. Je tikt op **See which app opens**. Het scherm met uitleg komt. Scrol rustig, zodat de hele tekst te lezen is.
3. Je gaat terug **zonder** akkoord te geven. Laat zien dat er niets aanstaat.
4. Je opent het scherm opnieuw, zet het vinkje, en zet Protecturtle aan in de instellingen van Android.
5. Je opent Instagram. Nitro staat ervoor, jullie ademen, en je kiest **Do something else**.
6. Je gaat naar **Deal**, dan **Rabbit holes**, en tikt op **Reddit**. Open reddit.com in Chrome: Nitro zit erop. Kies **New tab**.

Zet je telefoon eerst op Engels. Gebruik de app van stap 4, uit de Play Store, en niet de testapp. Claude helpt met de knoppen als je zover bent.

## 4. De dienst op de achtergrond

Google noemt dit **Foreground service permissions**, soort **Special use**.

| Vraag | Antwoord |
|---|---|
| Wat doet hij? | `Notices which app came to the front, so the shield the user set up can appear. It only runs when the accessibility service is off or was stopped by the phone.` |
| Wat als hij later start of stopt? | `The shield would come too late or not at all, and the user would be inside the app before the pause they asked for.` |
| Video | dezelfde soort opname: alleen **Gebruiksgegevens** aan, niet de toegankelijkheid, en dan Instagram openen |

## 5. Producten

**Monetize with Play → Products.** Kan zodra er een app-bestand bij Google staat, dus na stap 4. De ID's moeten **precies** zo heten, anders vindt de app ze niet. Het zijn er twee. Een
jaarabonnement en een aanbieding horen er niet bij, en ook geen gratis proefperiode: de gratis maand zit in de app zelf, en Google hoeft er niets van te weten.

**One-time products → Create one-time product** (één keer betalen)

| Vak | Invullen |
|---|---|
| Product ID | `turtle_lifetime` |
| Name | `Protecturtle Premium, paid once` |
| Description | `Nitro guards all your apps. No subscription, nothing renews.` |
| Purchase option | ID `once`, soort **Buy** |
| Price | Netherlands **€ 24,99**, daarna **Activate** |

**Subscriptions → Create subscription** (per maand)

| Vak | Invullen |
|---|---|
| Product ID | `turtle_premium` |
| Name | `Protecturtle Premium` |
| Benefits | `Nitro guards all your apps` · `One deal for all your apps` · `Turtle mode for everything at once` (geen prijs en geen "gratis maand": dat mag daar niet) |
| Base plan | ID `monthly`, **Auto-renewing**, 1 maand, Netherlands **€ 2,99**, daarna **Activate** |
| Offer | geen |

**Kijk de prijs na.** Vul je bij Google één bedrag in voor alle landen tegelijk, dan rekent hij dat als bedrag zonder btw en komt de btw er nog bij. Bij **Netherlands** moet de
klant € 24,99 en € 2,99 zien. Staat er iets anders, tik dan op het potloodje naast Netherlands en vul het bedrag daar in.

Zet de Nederlandse naam en beschrijving er als vertaling bij: `Protecturtle Premium, één keer betaald` met `Nitro bewaakt al je apps. Geen abonnement, er wordt niets verlengd.`

## 6. De landen

**Test and release → Production → Countries / regions.** Kies voor de start alleen **Netherlands**. Zo zien we eerst of de app en de prijs kloppen. Andere landen zet je er later in
één tik bij. Doe hetzelfde bij **Closed testing → Manage track → Countries / regions**, anders kunnen je testers de app niet vinden.

## 7. Na de 14 dagen: Apply for production

Google vraagt dit alleen bij een persoonlijk account van na 13 november 2023 ([uitleg](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en)). Vul alleen in
wat echt zo was; Google ziet zelf hoeveel testers de app gebruikten.

**Houd tijdens de proef bij:** hoeveel mensen hem installeerden, wat ze gebruikten, wat ze letterlijk zeiden, en wat we daarna veranderden. Stuur het aan Claude, dan schrijft die de
antwoorden bij de eerste en de laatste groep vragen.

| Google vraagt | Antwoord |
|---|---|
| Hoe makkelijk vond je testers? | eerlijk kiezen |
| Gebruikten ze alles, en net zoals gewone gebruikers? | na de proef |
| Wat zeiden ze, en hoe vroeg je dat? | na de proef: vijf vragen na een week, per appje of in een gesprek |
| Voor wie is de app? | `People from 16 to 25 in the Netherlands who lose more time to TikTok, Instagram and YouTube than they want to. It is not for children: the app starts at 16.` |
| Wat heeft iemand eraan? | `Protecturtle puts a calm moment between you and the app you open without thinking. A turtle stands in front of it, you breathe together for eight seconds, and then you choose. One agreement covers all your apps together, and walking away earns shells in a friendly race against animals. There is no account, no advertising and no tracking: how you use your phone never leaves it.` |
| Hoeveel installaties verwacht je in het eerste jaar? | de laagste groep die past; het is maar een schatting |
| Wat heb je veranderd na de test? | na de proef |
| Hoe weet je dat hij klaar is? | na de proef |

