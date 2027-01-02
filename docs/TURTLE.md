# Protecturtle: een eigen app, voor jongeren

Voor Geoff. Protecturtle (tot 2026-12-29 Turtle Mode) staat sinds 2026-12-29 in zijn eigen GitHub-map. ScreenLimit staat ergens anders en verandert hier niet door.

- 2026-12-28: "We gaan de app herbouwen met een andere naam en logo. Neem de foto als leidraad voor de nieuwe app. Het moet helemaal gamified
  zijn met ranking en speels zijn. Met een eigen turtle als 'schild' [...] de app moet de afspraken als basis nemen."
- 2026-12-29: "Ja doe alles, het mag gewoon een nieuwe app worden, ik denk dat deze versie meer op de jongeren gericht zal zijn. Dus ook de
  marketing, anders dan ScreenLimit."
- 2026-12-29, over de naam: "Protecturtle is echt goed", en: "Ja zet alles om naar prtecturtle en logo a."

Wat jij zelf moet doen (naam nakijken, domein, Play Console) staat in **`docs/TURTLE-STAPPEN.md`**. Hoe we hem laten zien staat in
**`docs/MARKETING.md`**, de winkelpagina in `store/` en de website in `site/`.

## Voor wie

**16 tot 25 jaar.** Scholieren, studenten en wie net werkt, die uren kwijt zijn aan TikTok, Instagram en YouTube.

- Jongeren van 15 tot 35 zitten 3,9 uur per dag op sociale media. Bijna twee derde vindt dat te veel, en 39% wilde dat het nooit was
  uitgevonden ([Emerce](https://www.emerce.nl/?p=6954819)). Ze willen dus wel, maar een app die streng doet of ze de les leest, werkt niet.
- Niet voor kinderen. Google keurt een winkelpagina af die kinderen aantrekt als de app niet voor kinderen is
  ([regels](https://support.google.com/googleplay/android-developer/answer/9867159?hl=en)). Beelden laten daarom studeren, werk, slapen en
  vrienden zien.
- Onder de 18 staat bij Premium: "Vraag het eerst aan je ouders."

## Hoe hij praat

De schildpad heet **Nitro**, tot jij hem anders noemt. "Dit is Nitro. Hij is niet snel." Traag, droog en trouw. Nooit boos, nooit streng.

| Moment | Wat hij zegt |
|---|---|
| Slogan | Traag wint. / Slow wins. |
| Alles dicht | Al je apps zijn dicht. Goede keuze. |
| Nacht | Je apps slapen al. Nu jij nog. |
| Een dag die misging | Gisteren won de haas. Kan iedereen gebeuren. |
| Race | 4e. Geen haast. |
| Pauze is om | Rond rustig af. Ik kom eraan. Langzaam. |

**Turtle mode** is de knop waarmee je alles even dichtzet (eerst "Schild omhoog"), en het is de zin die mensen moeten gaan zeggen: "Ik zit in
turtle mode."

## Het idee

Een schildpad bewaakt je apps. Zijn schild is het schild, en jij speelt het enige spel dat je wint door je telefoon weg te leggen.

1. **Jij maakt één afspraak**, voor al je apps samen.
2. **Je schildpad let erop.** Open je een app, dan gaat hij ervoor staan en halen jullie samen even adem.
3. **Loop je weg, dan win je schelpen.** Daarmee ren je elke week een race, stijg je in rang en krijgt hij nieuwe schilden.

## De naam

**Protecturtle:** protector (beschermer) + turtle. De naam zegt wat hij doet: een schildpad die de wacht houdt bij je apps. Eén woord, met alleen de P
als hoofdletter. In het logo is "Protec" donker en "turtle" zeegroen, zodat je de schildpad erin ziet.

- **Nagekeken op 2026-12-29:** geen app met die naam in Google Play (VS en Nederland) of de Amerikaanse App Store, niets op internet, en
  protecturtle.app, .com, .net en .nl zijn vrij.
- **Nog niet nagekeken:** het merkenregister. Dat laat geen automatische zoekopdrachten toe; Geoff kijkt zelf op https://www.tmdn.org/tmview (naam
  intypen, klassen 9 en 42), vóór hij iets betaalt.
- **Let op:** je kunt even denken dat het om schildpadden redden gaat, en er is een organisatie voor zeeschildpadden die ProTECTOR heet. In Google Play
  staat er daarom "App Blocker" achter.
- **Het logo** is A: Nitro kijkt over zijn schild, op zonnig geel. Dat was het al.
- **De schildpad blijft Nitro.** Shelly kan niet: zo heet al een [slak die apps blokkeert](https://apps.apple.com/app/id6757734582), met "Shell Mode". Op de
  iPhone is er ook een [schildpad](https://apps.apple.com/us/app/id6740893646).
- Reservenaam: Capturtle.

De naam staat op één plek (`src/config/brand.ts`). Anders noemen: daar veranderen, en `tools/rename.py` voor de vertaalde teksten. De naam in
Google Play staat in `store/LISTING.md`.

## De afspraak

> Ik gebruik **mijn 3 apps** samen **60 minuten** per dag, hooguit **10 minuten** achter elkaar.

Dat heeft iedereen. Elk gekleurd woord is een knop. Met de **+** kies je regels die elk een eigen vraag beantwoorden, en met een tik haal je ze weer weg:

| Vraag | Regel |
|---|---|
| Welke app? | TikTok hooguit 20 minuten daarvan (of: blijft dicht) |
| Wanneer? | Dicht van 22:30 tot 07:00 (staat bij een nieuwe afspraak al aan) |
| Hoe vaak? | Hooguit 8 keer openen, alle apps samen |
| Hoe streng? | Op is op. Zonder deze regel: 5 minuten extra na een wachttijd die steeds langer wordt |
| En dan? | Dan ga ik lezen, wandelen of iets van jezelf |

- Een eigen limiet zit altijd **binnen** het totaal. Is het totaal op, dan is alles dicht.
- Strenger geldt meteen, ruimer pas de volgende dag. Een dag begint om 06:00.
- Alleen de tijd die je echt in een app zit telt. Ben je binnen een minuut terug, dan komt er geen nieuw schild.
- Los daarvan: **turtle mode** (alles even dicht), **vaste tijden** (Studeren op werkdagen van 9 tot 12), en **konijnenholen en de achterdeur** voor websites (hieronder).
- De noodknop staat op elk schild, één keer per dag voor alles samen. Niet op gok- en 18+ sites.

## Konijnenholen en de achterdeur

Geoff, 2026-12-30: "Die websites blokkeren moet anders het moet voor jongeren zijn.. kom met iets wat met deze nieuwe app klopt." Daarvoor was het een lijst met
adressen en schakelaars. Nu is het een stukje strand, onder **Afspraak**.

- **Een konijnenhol** is een site waar je even in kijkt, en waar je twee uur later weer uit kruipt. Hugo de haas graaft ze ("Hazen graven geen holen. Hugo wel."). Tik op een
  hol en je schildpad gaat erop zitten: die site is dicht. Nog een tik en hij stapt eraf. De bekendste liggen er al (`src/data/sites.ts`), en met de **+** maak je er
  zelf een.
- **De achterdeur.** Wie TikTok dichtzet, gaat naar tiktok.com. Met de achterdeur dicht telt de website van een app gewoon mee met die app: hetzelfde schild, dezelfde
  minuten. YouTube Music en YouTube Studio blijven open.
- **Twee diepe holen:** gokken en 18+, in één tik. Daar kan een slot op, voor 7, 30 of 90 dagen of voor altijd. Er weer af gaat alleen met de sleutel van een vriend, of na
  24 uur wachten. En er staat altijd bij met wie je kunt praten.
- Op het schild van een konijnenhol staan twee uitwegen: **Nieuw tabblad** (je browser gaat verder zonder die site) en na het ademen **Toch openen**, tien minuten lang. Het
  ademen duurt 8 tellen, en elke keer dat je hem die dag toch opent een rondje langer, tot 24 (`src/lib/firmness.ts`).
- **Hoe hij het weet:** hij leest alleen het adres in de adresbalk, en alleen zolang er iets dicht is. Nooit de pagina. Het werkt in Chrome, Samsung Internet, Firefox,
  Brave en Edge. Zonder "Zie welke app opent" kan het niet, en dat zegt het scherm er dan bij.
- Heeft Android de app gesloten, dan let het deel in Kotlin zelf op de adressen (`ForegroundBus.kt`) en roept het de app erbij.
- Alles hiervan is gratis (`src/lib/premium.ts`).

## Wat de schildpad laat zien

| Moment | Houding | Kleur |
|---|---|---|
| Je opent een app | Hij ademt met je mee, 8 tellen | Mint |
| Zoveel minuten achter elkaar om | Hij staat ervoor met zijn schild | Lime |
| Op voor vandaag | Hij kruipt in zijn schild, bordje "Dicht" | Goud |
| Nacht | Hij slaapt met een slaapmuts | Blauw |
| Turtle mode of een vaste tijd | Hij houdt de wacht | Blauw |
| Een app die altijd dicht blijft | Hij houdt de wacht, met een slot | Koraal |
| Een konijnenhol | Hij zit erop, met Hugo's oren er nog uit | Goud |
| Gokken of 18+ | Hij zit erop, met een slot als jij dat koos | Koraal |
| De website van een app (de achterdeur) | Hetzelfde als bij die app, met de deur achter hem | Zoals bij de app |

Elke situatie heeft één vast beeld, dat nooit wisselt (Geoff, 2026-12-24).

## Het spel

Alles wordt geteld uit wat de telefoon toch al opschreef (`src/game/rules.ts`, met tests).

- **Schelpen.** Dag gelukt 50, halve dag 20, minuten over tot 30, weggelopen 5 (hooguit 6 keer per dag), turtle mode 1 per 2 minuten (tot
  anderhalf uur per dag), een opdracht 15, alle drie nog eens 15.
- **Dagen op rij.** Een gelukte dag telt erbij. Een halve dag laat de rij **wachten**, en breekt hem niet. Elke 7 dagen win je een reserveschild
  (hooguit 2) dat één slechte dag opvangt.
- **Drie opdrachten per dag**, die bij je afspraak passen.
- **De race**, van maandag tot en met zondag, tegen Hugo de haas, Wies de walvis en hun vrienden. De haas sprint op maandag en valt woensdag in
  slaap. Hij wordt elke week ongeveer zo snel als jij was, dus je loopt vooral tegen jezelf. Jij van vorige week doet ook mee, als geest.
- **Tien rangen**, van Ei tot Legende, elk met een nieuw schild voor je schildpad.
- **Twaalf prijzen**, in brons, zilver en goud.
- **'s Ochtends** vertelt hij hoe gisteren ging.

**Wat het spel bewust niet doet**

- Het pakt nooit iets af: schelpen en rangen blijven.
- Het beloont wegleggen, nooit de app openen. Je hoeft er niet voor terug te komen: alles telt vanzelf.
- Het verzint geen mensen. De anderen zijn dieren, en dat staat erbij.
- Er gaat niets van de telefoon af. Geen account, geen ranglijst op een server.

## Hoe het eruitziet

- **Overdag het strand, 's avonds de diepe zee.** Crème met mintgroene wolken, en donkerblauw met licht van ver boven. Het volgt de telefoon; bij
  Meer kies je zelf. Alle kleuren staan in `src/theme/colors.ts`, nooit in een scherm.
- **Letters:** Baloo 2 voor koppen en cijfers, Nunito voor de rest.
- **Knoppen staan omhoog** en gaan onder je duim naar beneden, met de donkere lijn van de schildpad eromheen.
- **Rood** staat alleen bij "je schild staat uit". Schermtijd is goudgeel, waarschuwingen zijn oranje.
- Met "Animaties verwijderen" aan staat alles stil.

## Schermen

Vandaag · Afspraak · Race · Week · Meer. Vanaf Week: het weekrapport (te delen als plaatje), Vandaag in cijfers, al je tijd terug.
De start: wie is hij, je laatste 7 dagen, hoeveel jaar dat is, zo speel je het, je apps, de afspraak, zijn schild vol maken (de twee
toestemmingen), de widget, en hem een naam geven. Daarna sta je op Vandaag. Een prijsscherm hoort niet bij de start.

## Gratis en Premium

Gratis is alles, voor één app naar keuze, zo lang je wilt. Premium is al je apps samen. Het hele spel zit in allebei: niemand koopt schelpen, en betalen maakt je
schildpad niet sneller. (Geoff, 2026-12-29: "Dus voer het hele plan in.")

- **De eerste maand zijn al je apps gratis**, in de app zelf (`src/lib/freeMonth.ts`). Niemand vult een betaalmiddel in, dus het kan ook nooit vanzelf een betaling
  worden. Dat staat er al bij het kiezen van je apps, en op dag één op Vandaag. De eerste bestanden bij Google hebben nog geen prijzen. Daar telt de maand niet: wie
  test, krijgt hem helemaal vanaf de dag dat de prijzen erin zitten.
- **Twee dagen voor het einde** komt er één bericht: wat er verandert, en dat je niets hoeft te doen. Daarna laat Vandaag één keer zien welke app gratis blijft.
- **Daarna betaal je één keer € 24,99, of € 2,99 per maand.** De bedragen staan in `src/data/prices.json`, ook voor de website. Geen jaarabonnement, geen einddatum en geen
  korting. Bij "per maand" staat tot wanneer dat voordeliger is.
- **Het prijsscherm gaat alleen open als iemand erom vraagt.** In de gratis maand staat er dat eerder kopen niets extra oplevert. Na de maand staan de drie keuzes onder
  elkaar: één keer, per maand, gratis.
- **Nooit dubbel betalen.** Wie per maand betaalt, kan pas één keer betalen als het maandabonnement is opgezegd. Google stopt dat namelijk niet vanzelf.
- **Opnieuw installeren geeft weer een gratis maand.** Dat is alleen te voorkomen met een account, en dat willen we niet. "Alles verwijderen" in de app geeft er geen.

## Nagekeken

- **624 tests** en ruim duizend willekeurige dagen op een nagemaakte telefoon in de tests, ook met de website van een app ertussen, en met schermen die Android zomaar
  weggooit: het schild komt op tijd en de tijd klopt.
- **34 wandelingen** door de app (`tools/preview/walk.js`), van de start tot "Alles verwijderen", ook door het einde van de gratis maand en het kopen, en **90 schermen op drie telefoonmaten**, de
  schilden op vijf, met de Android-knoppen (`tools/preview/fits.js`), in het Nederlands en Engels: geen knop zit erachter en geen tekst is afgekapt. Gevonden op 2027-01-02: op een Galaxy S
  viel het streepje dat met je ademt achter de knop, als de titel en de tip allebei twee regels zijn. Nitro wordt dan nu iets kleiner getekend.
- **Op een trage telefoon** (`tools/preview/flash.js`): staat er tijdens het laden iets wat niet waar is? Gevonden op 2027-01-02: Week zei dan even "Bijna" tegen iemand
  met uren gewonnen tijd. Nu staat er dat je week wordt opgehaald.
- **Nagemaakt Android 14:** start, schild, balkje naast de klok, het schild dat na 3 minuten vanzelf komt, weglopen met +5, de race, en de
  widget op het beginscherm. Gevonden en opgelost: 's nachts stonden de klok en de Android-knoppen donker op donker, met een witte waas onderaan;
  vette letters vielen terug op de letter van Android; en stoppen bij het tweede schild leverde geen schelpen op.
- **De konijnenholen en de achterdeur in een echte Chrome** (2026-12-30), op hetzelfde nagemaakte Android: het schild komt over reddit.com, tiktok.com en een goksite, de
  minuten op tiktok.com tellen mee met TikTok, en op nu.nl staan ze stil.
- Daar gevonden en opgelost: **Nitro kwam wel, maar met Vandaag erop in plaats van het schild.** Had Android de app gesloten, dan gooide het ons scherm weg zodra er weer een
  app openging, en het schild ging mee. Het bewaken hangt nu niet meer aan het scherm (`src/services/foregroundWatcher.ts`), en ons venster staat na een schild gewoon tussen je
  recente apps. Veeg je Protecturtle daar weg, dan gaat het bewaken door, ook midden in een bezoek en ook zonder "Zie welke app opent".
- **Nagemaakt Android 16, met de app zoals hij naar Google gaat** (2027-01-02), dus met verkleinde programmacode: start, schild, balkje, het schild na precies 3 minuten, weglopen, de race, de app
  wegvegen, het bewaken zonder "Zie welke app opent", de widget, je race delen en het toetsenbord. `tools/android/from-store.sh` snijdt de app uit het bestand
  voor Google, met Googles eigen gereedschap, dus het is precies wat iemand uit de winkel krijgt. Daar gevonden en opgelost:
  - **De verkleinde app startte niet.** Het gereedschap van Android dat de code verkleint, dacht dat een stuk van Expo nergens voor diende. `modules/turtle-native/android/proguard-rules.pro` zegt nu
    wat het moet laten staan, en `scripts/check-build.py` keurt een bestand zonder die regels af.
  - **Eén veeg terug en je zat in Instagram.** Android 16 zegt de app niet meer dat je terug veegt, tenzij die erom vraagt (`withBackButton`). Nu kom je op je beginscherm.
    Testapp 3 heeft deze fout nog.
  - **Tekst liep door de klok.** Wat scrolde, schoof dwars door de tijd bovenin. Nu stopt het eronder.
- Gevonden: één ontbrekend getal in een oude dag maakte overal "NaN" van. `wholeLog` in `src/lib/deal.ts` vult dat nu aan, en de wandelingen
  keuren elk scherm met een kapot getal af.
- **Nog niet:** een echte telefoon, Android 15, een tablet, een echte aankoop, en de konijnenholen in Samsung Internet en Firefox. Op het nagemaakte Android 16 zit geen browser, dus de holen en
  de achterdeur zijn alleen op 14 bekeken.

## Waar het staat

- `src/lib/deal.ts`: de regels van de afspraak. `src/deal/`: de zinnen, hun woorden en de vensters.
- `src/holes/`: het strand met de konijnenholen en de achterdeur. `src/lib/sites.ts`: welk adres bij welk hol of welke app hoort.
- `src/game/`: het spel. `rules.ts` rekent, `store.ts` bewaart, `words.ts` heeft de namen, `Track.tsx` tekent de race.
- `src/turtle/`: de schildpad en alle kleine tekeningen als vormen, met tien schilden (`skins.ts`). `<Turtle pose="guard" drain={0.4} />` laat
  zijn schild leeglopen.
- `src/widgets/`: de widgets, met dezelfde tekeningen. `ClockPill.kt`: het groene balkje naast de klok.
- `tools/turtle/`: maakt de tekeningen (`build_poses.py`, `build_things.py`), de iconen (`icons.py`) en de letters voor de widget (`fonts.py`).
- `tools/preview/`: elk scherm in een browser bekijken (`README.md`). `&look=dark` voor de avond, `&news=1` voor de ochtend.

## Los van ScreenLimit

- **Eigen app-id:** `app.protecturtle` (testapp: `app.protecturtle.test`). Ze kunnen naast elkaar op één telefoon staan.
- **Weggehaald**, omdat deze app het niet nodig heeft: accounts, vrienden uitnodigen, studentenprijs, de handleiding, overstappen van een oude
  versie, Duits en Frans, en alles van de website en winkelpagina van ScreenLimit.
- **Eigen teksten, beelden en slogan.** Google staat niet toe dat één maker apps uitbrengt die te veel op elkaar lijken
  ([regels](https://support.google.com/googleplay/android-developer/answer/9899034?hl=en)).
- **Eigen privacytekst en voorwaarden** (`src/data/legal.json`), in de app en op de website dezelfde.
- Vóór de echte versie gaan de testknoppen eruit (`src/simple/`, `src/deal/TestCard.tsx`).

## Later: racen tegen echte mensen

Geoff, 2026-12-30: "Ook wil ik kijken of in de toekomst een race tegen andere mensen mogelijk is met een leader board." Het kan. Er is nog niets van gebouwd: voor het
eerst gaat er dan iets van de telefoon af, dus eerst een ja.

Geoff, 2027-01-02: "Laat de race dan maar even." Hij wacht dus tot na de start, en tot Geoff er zelf om vraagt.

**De kleinste vorm, zonder server:** je stuurt je stand zelf in jullie groepsapp, zoals bij Wordle. Wie erop tikt, ziet jouw schildpad op het eigen strand. Bij ons komt niets binnen. De
stand verandert alleen als iemand hem opnieuw stuurt, en valsspelen is makkelijk.

**Voorstel met een server, in deze volgorde**

1. **Een race met vrienden, via een link.** Twee tot tien mensen, elke maandag opnieuw. Iedereen loopt met zijn eigen schild over hetzelfde strand. Dit werkt al met één
   vriend, en iedereen die meedoet stuurt de app door.
2. **Een ranglijst met onbekenden**, pas als er een paar honderd mensen meedoen, want daarvoor is hij leeg. Groepjes van ongeveer 30 die even snel zijn als jij, elke week
   nieuwe. Geen lijst van de hele wereld: daar staat bijna iedereen onderaan, en valsspelers bovenaan.

**Wat er van de telefoon af gaat, alleen bij wie meedoet:** een bijnaam uit onze eigen lijst, zijn schild, zijn schelpen van deze week, en een willekeurig nummer waaraan de
server hem herkent. Nooit apps, minuten, de afspraak, een leeftijd of een mailadres. Wie stopt, is meteen van de server af.

**Hoe het bij dit spel blijft passen**

- Het staat uit tot je zelf meedoet. De race tegen Hugo blijft voor wie dat niet wil.
- Geen account, chat, foto's of zelfgetypte namen: dan valt er niets te bewaken. Hoe een vriend echt heet, typ je op je eigen telefoon, en daar blijft het.
- Nooit een bericht dat iemand je inhaalt. Het spel roept je niet terug.
- Valsspelen heeft een plafond: op één dag zijn hooguit 215 schelpen te winnen (`SHELLS` in `src/game/rules.ts`), en meer neemt de server niet aan.
- Nog uit te zoeken: wie een ruime afspraak maakt, wint makkelijker schelpen. Onder vrienden lost dat zichzelf op, onder onbekenden niet.

**Wat het vraagt:** een kleine server bij Cloudflare, waar de website ook komt (gratis om te beginnen), en nieuwe teksten: de privacytekst, de antwoorden voor Google, en
elke plek waar nu staat dat alles op je telefoon blijft.
