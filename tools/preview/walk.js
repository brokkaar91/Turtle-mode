/**
 * Walks through the app as someone with a phone would: opens apps, waits, taps the shield, and reads what is on screen.
 * The real watcher, rules, stores and screens run together on the made-up phone (shims/phone.js); the clock is ours.
 *   python3 tools/preview/build.py && NODE_PATH=$(npm root -g) node tools/preview/walk.js "$PREVIEW_DIR/dist" [part of a name, or 1/3]
 */
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const DIST = process.argv[2], part = /^(\d)\/(\d)$/.exec(process.argv[3] ?? ''), only = part ? undefined : process.argv[3];
const types = { '.js': 'text/javascript', '.html': 'text/html', '.ttf': 'font/ttf', '.png': 'image/png', '.json': 'application/json', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => { let f = path.join(DIST, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(DIST, 'index.html'); r.writeHead(200, { 'content-type': types[path.extname(f)] ?? 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
const IG = 'com.instagram.android', TT = 'com.zhiliaoapp.musically', YT = 'com.google.android.youtube';
let bad = 0, n = 0, turn = 0;

(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch(), base = `http://localhost:${srv.address().port}`;

  const AT_ONCE = Number(process.env.AT_ONCE ?? 4), line = []; let busy = 0;
  const enter = async () => { if (busy >= AT_ONCE) await new Promise((go) => line.push(go)); else busy++; }, leave = () => { const next = line.shift(); if (next) next(); else busy--; };
  async function walk(name, at, query, f, start = '/today') {
    if (only && !name.includes(only)) return;
    if (part && turn++ % Number(part[2]) !== Number(part[1]) - 1) return;
    await enter();
    try { await once(name, at, query, f, start); } finally { leave(); }
  }
  async function once(name, at, query, f, start) {
    const ctx = await b.newContext({ viewport: { width: 380, height: 900 }, locale: 'nl-NL', timezoneId: 'Europe/Amsterdam', reducedMotion: 'reduce' });
    const p = await ctx.newPage(); p.setDefaultTimeout(Number(process.env.PATIENCE ?? 2500)); const errs = [], log = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('dialog', (d) => d.accept());
    await p.clock.install({ time: new Date(at) });
    await p.goto(`${base}${start}?lang=nl&apps=3${query}`, { timeout: 40000 }); await p.clock.runFor(2500); await p.waitForTimeout(900); await p.clock.runFor(500);
    const settle = async () => { await p.waitForTimeout(170); await p.clock.runFor(700); await p.waitForTimeout(170); await p.clock.runFor(300); await p.waitForTimeout(60); };
    const me = {
      p, settle,
      ok(what, yes, got) { n++; if (!yes) { bad++; log.push(`FOUT  ${what}  →  ${String(got).replace(/\s+/g, ' ').slice(0, 420)}`); } else log.push(`goed  ${what}`); },
      text: async () => (await p.evaluate(() => {
        const out = [], walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        for (let t = walker.nextNode(); t; t = walker.nextNode()) if (t.data.trim() && t.parentElement.checkVisibility() && t.parentElement.getBoundingClientRect().width > 0) out.push(t.data);
        return out.join(' | ');
      })).replace(/\u00a0/g, ' '),
      /** What is on screen must match all of these, and none of `not`. */
      async see(what, yes, not = []) { const t = await me.text(), all = [t, t.replace(/ \| /g, ' ')]; const has = (r) => all.some((x) => r.test(x)); if (/NaN|undefined|\[object|Infinity|\bnull\b/.test(t)) me.ok(`${what}: geen kapotte getallen`, false, t); me.ok(what, [yes].flat().every(has) && ![not].flat().some(has), t); },
      async open(pkg) { await p.evaluate((x) => window.phone.open(x), pkg); await settle(); },
      async home() { await p.evaluate(() => window.phone.home()); await settle(); },
      async wait(min) { await p.clock.runFor(Math.round(min * 60000)); await settle(); },
      async tap(label, role = 'button') { await p.getByRole(role, { name: label }).last().click().catch((e) => me.ok(`tikken op ${label}`, false, e.message)); await settle(); },
      /** The app's own router, as a link inside the running app. */
      async go(to) { await p.evaluate((u) => { history.pushState({}, '', u); dispatchEvent(new PopStateEvent('popstate')); }, to); await settle(); },
      /** Walks away: the turtle goes with them for a second and a half, and then the phone is home. */
      async leave(label) { await me.tap(label); await p.clock.runFor(1700); await settle(); },
      async hold() { const b2 = p.getByRole('button', { name: /Houd/ }).last(); await b2.hover(); await p.mouse.down(); await p.clock.runFor(3400); await p.mouse.up(); await settle(); },
      mine: async () => Number(/Dat ben jij \| (\d+)/.exec(await me.text())?.[1] ?? NaN),
      messages: () => p.evaluate(() => Object.values(window.phone.messages).join(' | ').replace(/\u00a0/g, ' ')),
      where: () => new URL(p.url()).pathname,
    };
    try { await f(me); } catch (e) { me.ok('liep vast', false, e.message); }
    me.ok('geen foutmeldingen', errs.length === 0, errs.join(' ; '));
    console.log(`\n${name}\n  ${log.join('\n  ')}`); await ctx.close();
  }

  const day = '2026-12-21T'; // a Monday
  // 90 minutes together; at half past two 28 of them went to Instagram, 16 to TikTok and 9 to YouTube.
  await Promise.all([
    walk('Een dag met drie apps', `${day}14:30:00+01:00`, '', async (m) => {
      await m.see('Vandaag: één getal voor alles samen', [/Nog over vandaag \| 37 min \| van je 90 minuten samen/, /Instagram \| 28 min/, /TikTok \| 16 min/]);
      await m.open(IG); await m.see('je opent Instagram: jullie halen adem', [/Haal even adem\./, /Nog 37 minuten vandaag/, /Adem in/]);
      m.ok('openen kan nog niet', await m.p.getByRole('button', { name: /Open voor 10 min/ }).last().isDisabled(), 'al te tikken');
      await m.wait(0.15); await m.tap(/Open voor 10 min/); await m.go('/today'); await m.see('het schild is weg', /Nog over vandaag/, /Haal even adem/);
      await m.wait(0.4); await m.home(); await m.see('een halve minuut gekeken kost hooguit een minuut', [/Instagram \| (28|29) min/, /3[67] min \| van je 90/]);
      await m.open(IG); await m.see('binnen een minuut terug: geen schild', /Nog over vandaag/, /Haal even adem/);
      await m.wait(3); await m.home(); await m.see('de tijd liep door', /34 min \| van je 90/);
      await m.wait(25); await m.see('buiten de app staat hij stil', /34 min \| van je 90/);
      await m.open(TT); await m.see('TikTok put uit dezelfde minuten', [/Haal even adem/, /Nog 34 minuten vandaag/]); await m.wait(0.15); await m.tap(/Open voor 10 min/);
      await m.wait(9); const say = await m.messages(); m.ok('een minuut voor het einde: het seintje', /Nog 1 minuut/.test(say), say);
      await m.wait(1); await m.see('dan staat hij er vanzelf voor', [/10 minuten achter elkaar/, /Nog 24 minuten vandaag/, /Kijk even op/]);
      const gone = await m.messages(); m.ok('en het seintje is weg', !/Nog 1 minuut/.test(gone), gone);
      await m.wait(0.15); await m.tap(/Nog 10 min/); await m.wait(10.1); await m.wait(0.15); await m.tap(/Nog 10 min/); await m.wait(10.1); await m.wait(0.15); await m.tap(/Nog 4 min/); await m.wait(4.02);
      await m.see('alles op: toch nog vijf, maar eerst wachten', [/Je 90 minuten zijn op/, /Toch nog 5 minuten\? Wacht dan eerst een halve minuut/]);
      await m.wait(0.6); await m.tap(/Toch nog 5 minuten/); await m.wait(5.1); await m.see('de volgende keer duurt het langer', /Wacht dan eerst 1 minuut/);
      await m.leave(/^Klaar$/); await m.open(YT); await m.see('en YouTube is ook op', /Je 90 minuten zijn op/); await m.leave(/Iets anders doen/);
      await m.go('/today'); await m.see('Vandaag klopt', /Op voor vandaag|Voor vandaag op|Klaar!/);
    }),
    walk('Op, en dan eerst wachten', `${day}14:30:00+01:00`, '&plans=0&left=1', async (m) => {
      const shut = () => m.p.getByRole('button', { name: /Toch nog 5 minuten/ }).last().isDisabled();
      await m.open(IG); await m.wait(0.15); await m.tap(/Open voor 1 min/); await m.wait(0.98); m.ok('de knop wacht mee', await shut(), 'al te tikken');
      await m.p.clock.runFor(18000); m.ok('na twintig tellen nog', await shut(), 'al te tikken'); await m.p.clock.runFor(14000); await m.settle(); m.ok('na een halve minuut niet meer', !(await shut()), 'nog dicht');
    }),
    walk('Weglopen wint schelpen', `${day}14:30:00+01:00`, '&instead=read,walk', async (m) => {
      await m.go('/race'); const before = await m.mine();
      await m.open(IG); await m.see('één idee, met een klein begin', [/Ga (lezen|wandelen)/], /Iets anders doen/);
      const first = /Ga lezen/.test(await m.text()) ? 'lezen' : 'wandelen', second = first === 'lezen' ? 'wandelen' : 'lezen';
      await m.tap(/Een ander idee/); await m.see('de pijltjes geven een ander', new RegExp(`Ga ${second}`), new RegExp(`Ga ${first}`));
      await m.p.getByRole('button', { name: new RegExp(`Ga ${second}`) }).last().click(); await m.p.waitForTimeout(120); await m.p.clock.runFor(500);
      await m.see('de schildpad gaat mee, en je krijgt schelpen', [/Een echt boek\. Respect!|Neem de tijd!/, /\+5/]);
      await m.p.clock.runFor(1500); await m.settle(); await m.go('/race'); const after = await m.mine(); m.ok('vijf schelpen erbij in de race', after === before + 5, `${before} → ${after}`);
      await m.go('/week'); await m.see('je maand telt mee', /\d+ keer koos je voor iets anders/);
      await m.wait(3); await m.open(IG); await m.see('de volgende keer weer een ander', new RegExp(`Ga ${first}`)); await m.leave(new RegExp(`Ga ${first}`));
    }),
    walk('Stoppen als de tijd om is telt ook', `${day}14:30:00+01:00`, '&plans=0', async (m) => {
      await m.go('/race'); const before = await m.mine(); await m.open(IG); await m.wait(0.15); await m.tap(/Open voor 10 min/); await m.wait(10.1);
      await m.see('na tien minuten staat hij ervoor', /10 minuten achter elkaar/); await m.p.getByRole('button', { name: /^Klaar$/ }).last().click(); await m.p.waitForTimeout(120); await m.p.clock.runFor(500); await m.see('stoppen: vijf schelpen', /\+5/);
      await m.p.clock.runFor(1500); await m.settle(); await m.go('/race'); const after = await m.mine(); m.ok('en ze staan ook in de race', after === before + 5, `${before} → ${after}`);
    }),
    walk('Op is op, en één app krijgt minder', `${day}14:30:00+01:00`, '&own=20&plans=0', async (m) => {
      await m.see('TikTok heeft een eigen limiet', /TikTok \| 16 van 20 min/);
      await m.open(TT); await m.see('nog 4 van zijn 20', [/Haal even adem/, /Nog 4 minuten vandaag/]); await m.wait(0.15); await m.tap(/Open voor 4 min/); await m.wait(4.2);
      await m.see('zijn eigen minuten zijn op: het bordje', [/Je 20 minuten TikTok zijn op/, /Dicht \| tot 06:00/], /Toch nog/); await m.leave(/^Klaar$/);
      await m.wait(2); await m.open(IG); await m.see('Instagram mag nog', /Haal even adem/); await m.leave(/Iets anders doen/);
      await m.open(TT); await m.see('TikTok blijft dicht', /Je 20 minuten TikTok zijn op/, /Open voor/); await m.leave(/Iets anders doen/);
      await m.wait(60 * 17); await m.open(TT); await m.see('de volgende ochtend is alles er weer', /Nog 20 minuten vandaag/);
    }),
    walk('Hoe vaak', `${day}14:30:00+01:00`, '&rules=1&used=0&plans=0', async (m) => {
      for (let n = 1; n <= 8; n++) { await m.open(n % 2 ? IG : YT); if (n === 1 || n === 8) await m.see(`keer ${n}, van alle apps samen`, new RegExp(`Keer ${n} van 8 vandaag`)); await m.wait(0.15); await m.tap(/Open voor 10 min/); await m.home(); await m.wait(2); }
      await m.open(IG); await m.see('na acht keer dicht, met minuten over', [/Je opende je apps al 8 keer/, /Dicht/], /Open voor/);
    }),
    walk('Regels met een plus', `${day}14:30:00+01:00`, '&used=0&plans=0', async (m) => {
      await m.go('/deal'); await m.see('de afspraak is één zin', /Ik gebruik mijn 3 apps samen 90 minuten per dag, hooguit 10 minuten achter elkaar, dicht van 22:30 tot 07:00/);
      await m.tap(/\+ Regel toevoegen/); await m.see('elke regel met zijn vraag', [/Kies wat bij je past/, /Welke app\?/, /Hoe vaak\?/, /Hoe streng\?/, /En dan\?/], /Wanneer\?/);
      await m.tap(/Hoe streng\?/); await m.wait(0.02); await m.see('Op is op, met uitleg', /blijven ze dicht tot morgen/); await m.tap(/Deze regel toevoegen/); await m.see('het staat in de zin', [/tot 07:00 \. Op is op \./, /Afgesproken/]);
      await m.tap(/^Op is op/); await m.tap(/Deze regel weghalen/); await m.see('en net zo makkelijk weer weg', /mijn 3 apps/, /07:00 \. Op is op/);
      await m.tap(/90 minuten\. Tik/); await m.see('tik op een woord', /Samen per dag/); await m.tap(/^Minder$/); await m.see('een stap minder', /75 minuten/); await m.tap(/Afgesproken!/); await m.see('strenger geldt meteen', /samen 75 minuten per dag/);
      await m.go('/today'); await m.see('en Vandaag weet het', /75 min/);
    }),
    walk('Meer ruimte wacht tot morgen', `${day}14:30:00+01:00`, '&plans=0', async (m) => {
      await m.go('/deal'); await m.tap(/90 minuten\. Tik/); await m.tap(/^Meer$/); await m.see('meer begint morgen', [/2u/, /meer ruimte begint morgen/i]); await m.tap(/Afgesproken, vanaf morgen/);
      await m.see('de zin is nieuw', [/samen 2u per dag/, /Afgesproken, vanaf morgen!/]); await m.wait(0.05); await m.see('en vandaag blijft het oude', /Dit geldt vanaf morgen\. Vandaag blijft het: samen 90 minuten/);
      await m.go('/today'); await m.see('vandaag nog 37', /37 min/); await m.wait(60 * 16.6); await m.open(IG); await m.see('morgen twee uur', /Nog 2u vandaag|Nog 120 minuten vandaag/);
    }),
    walk('Het moment voor meldingen', `${day}14:30:00+01:00`, '&notif=0', async (m) => {
      await m.see('Vandaag vraagt er niet om', /Nog over vandaag/, /Ja, graag/);
      await m.open(IG); await m.see('het schild vooraf ook niet', /Haal even adem/, /Volgende keer een seintje/); await m.wait(0.15); await m.tap(/Open voor 10 min/); await m.wait(10.2);
      await m.see('de eerste keer dat de tijd om is: een seintje de volgende keer?', [/10 minuten achter elkaar/, /Volgende keer een seintje\?/, /Nog 10 min/]);
      await m.tap(/Ja, graag/); await m.see('Android vraagt het, en het is geregeld', [/Geregeld/, /Nog 10 min/], /Ja, graag/);
      await m.tap(/Nog 10 min/); await m.wait(9.1); const say = await m.messages(); m.ok('en de volgende keer komt het', /Nog 1 minuut/.test(say), say);
      await m.wait(1.1); await m.see('daarna vraagt het nooit meer', /10 minuten achter elkaar/, /Volgende keer een seintje/);
    }),
    walk('Android toont de vraag niet meer', `${day}14:30:00+01:00`, '&notif=0&asked=never', async (m) => {
      await m.open(IG); await m.wait(0.15); await m.tap(/Open voor 10 min/); await m.wait(10.2); await m.see('dan vraagt het schild het ook niet', /10 minuten achter elkaar/, /Volgende keer een seintje/);
    }),
    walk('Het schild gaat weer aan', `${day}14:30:00+01:00`, '&notif=0&detect=0&grant=1&consent=1', async (m) => {
      await m.see('de schildpad roept om hulp', [/Staat uit/, /Help!/]); await m.go('/health'); await m.tap(/Weer aanzetten/); await m.see('weer aan: een seintje als dit nog eens gebeurt?', /Een seintje als dit weer gebeurt\?/);
      await m.tap(/Ja, graag/); await m.see('geregeld', /Geregeld/, /Ja, graag/);
    }),
    walk('Vandaag niet meer en de noodknop', `${day}14:30:00+01:00`, '', async (m) => {
      await m.open(IG); await m.tap(/Vandaag niet meer/); await m.go('/today'); await m.see('Instagram is dicht, de rest niet', [/Instagram \| .*dicht/, /TikTok \| 16 min/]);
      await m.open(IG); await m.see('hij slaapt', [/Klaar voor vandaag|Vandaag niet meer/, /Per ongeluk/]);
      await m.tap(/Per ongeluk/); await m.see('terugzetten: alles is er nog', /Nog 37 minuten vandaag/);
      await m.tap(/Noodopening/); await m.hold();
      await m.go('/today'); await m.see('ingedrukt houden: open', /Nog over vandaag/, /Noodgeval/);
      await m.wait(10.1); await m.see('na 10 minuten is het schild terug', [/Je tijd is om/, /Nog 37 minuten vandaag/]);
      await m.tap(/Noodopening/); await m.see('de noodknop is op voor vandaag', /vandaag al gebruikt|Morgen/, /Houd ingedrukt/);
      await m.p.keyboard.press('Escape'); await m.settle(); await m.go('/today'); await m.see('en er is niets af', /37 min \| van je 90/);
    }),
    walk('Een vaste tijd maken', `${day}14:30:00+01:00`, '&plans=0', async (m) => {
      await m.go('/plan'); await m.see('een nieuwe is een zin', [/op werkdagen/, /al mijn apps/]);
      await m.tap(/^Werk$/, 'radio'); await m.see('Werk vult de rest in', [/09:00/, /17:00/, /gaan meteen dicht, tot 17:00/]);
      await m.tap(/Zo doen we het/); await m.go('/today'); await m.see('op Vandaag loopt hij', [/Werk/, /17:00/]);
      await m.open(TT); await m.see('TikTok: hij houdt de wacht, met de zin', [/Werk/, /Dicht tot 17:00/, /al mijn apps/]);
      await m.tap(/Toch weer openen/); await m.see('toch weer openen: de gewone vraag', /Nog 37 minuten vandaag/); await m.leave(/Iets anders doen/);
      await m.go('/today'); await m.see('en Vandaag is weer gewoon', /Nog over vandaag/, /Dicht tot 17:00/);
      await m.go('/plans'); await m.see('hij staat in de lijst', [/Werk/, /Op werkdagen, 09:00 – 17:00/, /Al mijn apps/]);
      await m.wait(24 * 60 - 60 * 4); await m.open(IG); await m.see('morgen om half elf is hij er weer', [/Werk/, /Dicht tot 17:00/]);
    }),
    walk('Een vaste tijd op slot', `${day}14:30:00+01:00`, '&plans=nowlocked', async (m) => {
      await m.open(YT); await m.see('schild met slot, geen weg terug', [/Studeren/, /Dicht tot/, /kan niet/], /Toch weer openen/);
      await m.tap(/Noodopening/); await m.hold(); await m.wait(10.2); await m.see('de noodknop geeft 10 minuten, dan is het schild terug', [/Studeren/, /Dicht tot/]);
      await m.leave(/^(Klaar|Iets anders doen)$/); await m.go('/plan?id=study'); await m.see('veranderen kan pas daarna', /op slot tot .* Daarna kun je hem veranderen/, [/Zo doen we het/, /Verwijderen/]);
    }),
    walk('Een vaste tijd begint terwijl je in een app zit', `${day}08:55:00+01:00`, '&used=0', async (m) => {
      await m.open(IG); await m.wait(0.15); await m.tap(/Open voor 10 min/); await m.wait(3.7); const say = await m.messages(); m.ok('om 08:59 het seintje', /Nog 1 minuut/.test(say), say);
      await m.wait(1.3); await m.see('om 09:00 het schild', [/Studeren/, /Dicht tot 12:00/]);
      await m.leave(/^Klaar$/); await m.wait(60 * 3); await m.open(IG); await m.see('na 12:00 zijn de andere minuten er nog', /Nog 86 minuten vandaag/);
    }),
    walk('De avond', `${day}22:26:00+01:00`, '', async (m) => {
      await m.open(IG); await m.wait(0.15); await m.tap(/Open voor 10 min/); await m.wait(4.2); await m.see('om 22:30 slaapt hij, ook halverwege', [/Welterusten/, /Dicht tot 07:00/, /Je apps slapen al/]);
      await m.leave(/^Klaar$/); await m.go('/today'); await m.see('Vandaag slaapt mee', [/Welterusten/, /07:00/]);
      await m.wait(60 * 8.7); await m.open(YT); await m.see('om zeven uur is alles er weer', /Nog 90 minuten vandaag/);
    }),
    walk('In turtle mode', `${day}14:30:00+01:00`, '&plans=0', async (m) => {
      await m.tap(/^Ga in turtle mode$/); await m.see('hoelang, met de schelpen erbij', [/Hoelang\?/, /15m \| \+7/, /1u \| \+30/]); await m.tap(/^15m$/, 'radio'); await m.tap(/15m in turtle mode/);
      await m.see('alles dicht', /14:4[5-6]/); await m.open(IG); await m.see('hij houdt de wacht', [/Turtle mode/, /Al je apps zijn dicht\. Goede keuze/, /Dicht tot 14:4/]);
      await m.tap(/Stop turtle mode/); await m.see('gestopt: weer de gewone vraag', /Nog 37 minuten vandaag/); await m.leave(/Iets anders doen/);
      await m.go('/today'); await m.tap(/^Ga in turtle mode$/); await m.tap(/^1u$/, 'radio'); await m.tap(/Zet het op slot/, 'switch'); await m.tap(/1u in turtle mode/); if (/Ja, op slot/.test(await m.text())) await m.tap(/Ja, op slot/);
      await m.open(TT); await m.see('op slot: geen weg terug', /Al je apps zijn dicht/, /Stop turtle mode/); await m.leave(/Iets anders doen/);
      await m.wait(61); await m.open(TT); await m.see('na een uur weer gewoon', /Nog 37 minuten vandaag/); await m.leave(/Iets anders doen/);
      await m.go('/today'); await m.see('en de opdracht is gelukt', /(15|30) minuten in turtle mode/);
    }),
    // The made-up phone is on these apps for two hours every day: that fits in three.
    walk('De volgende ochtend', `${day}14:30:00+01:00`, '&plans=0&instead=read&agree=180', async (m) => {
      await m.see('33 dagen op rij', /33 dagen/); await m.open(IG); await m.leave(/Ga lezen/); await m.home();
      await m.wait(60 * 17.5); await m.go('/deal'); await m.go('/today'); await m.wait(0.05);
      await m.see('hij vertelt hoe het ging', [/Gisteren is gelukt!/, /Aan je afspraak gehouden \| \+50/, /Iets anders gedaan \| \+5/, /34 dagen op rij/]);
      await m.tap(/^(Op naar vandaag|Nieuw schild aandoen|Naar vandaag)/); await m.see('en dan de nieuwe dag', [/34 dagen/, /3u|180 min/], /Gisteren is gelukt/);
    }),
    walk('Een dag die uit de hand liep', `${day}14:30:00+01:00`, '&plans=0&agree=60&used=0', async (m) => {
      await m.wait(60 * 17.5); await m.go('/deal'); await m.go('/today'); await m.wait(0.05);
      await m.see('een reserveschild vangt het op, zonder verwijt', /Je reserveschild ving het op/); await m.tap(/^Op naar vandaag/); await m.see('en de rij blijft staan', /33 dagen/, /Je reserveschild/);
    }),
    walk('Een oude dag met een getal te weinig', `${day}14:30:00+01:00`, '&broken=1', async (m) => {
      await m.see('Vandaag blijft kloppen', /Nog over vandaag/); await m.open(IG); await m.see('en het schild ook', /Haal even adem/); await m.leave(/Iets anders doen/); await m.go('/week'); await m.see('en Week', /Tijd terug/);
    }),
    walk('Gratis', `${day}14:30:00+01:00`, '&free=1', async (m) => {
      await m.see('één app telt', [/van je 90 minuten/, /Je gratis maand is voorbij/, /Instagram is je gratis app/, /Bewaak al mijn apps/]);
      await m.open(TT); await m.see('TikTok rust: geen schild', /Nog over vandaag/, /Haal even adem/); await m.open(IG); await m.see('Instagram wel', /Haal even adem/); await m.leave(/Iets anders doen/);
      await m.go('/today'); await m.tap(/Prima zo/); await m.see('het kaartje is weg', /Nog over vandaag/, /is je gratis app/);
      await m.go('/plans'); await m.see('een vaste tijd noemt je ene app', /Instagram/, /Al mijn apps/);
    }),
    // The month began on 22 November at half past two, so it ends on 23 December at six.
    walk('De gratis maand stopt', `${day}14:30:00+01:00`, '&month=29&seen=1', async (m) => {
      await m.see('de laatste dagen telt alles nog', /van je 90 minuten/, [/gratis maand/, /is je gratis app/]); await m.open(TT); await m.see('TikTok heeft een schild', /Haal even adem/); await m.leave(/Iets anders doen/);
      m.ok('nog geen bericht', !/gratis maand/.test(await m.messages()), await m.messages()); await m.wait(155); m.ok('twee dagen ervoor, om vijf uur, één bericht', /Je gratis maand stopt op 23 december/.test(await m.messages()), await m.messages());
      await m.go('/more'); await m.see('en Meer zegt tot wanneer', /Gratis tot 23 december/);
      await m.wait(60 * 37 + 40); await m.open(TT); await m.see('om zes uur is hij voorbij: TikTok opent gewoon', /./, /Haal even adem/); await m.open(IG); await m.see('Instagram houdt zijn schild, ook dat van de nacht', /Dicht tot 07:00/); await m.leave(/Iets anders doen/);
      await m.go('/deal'); await m.go('/today'); const t = await m.text(); if (/Op naar vandaag/.test(t)) await m.tap(/^Op naar vandaag/);
      await m.see('en Vandaag legt het één keer uit', [/Je gratis maand is voorbij/, /Instagram is je gratis app/]); await m.tap(/Kies een andere app/); await m.see('een andere app kiezen kan', [/Eén app is gratis, zo lang je wilt/, /TikTok \| \d+ min \| Rust/]);
    }),
    walk('Kopen in de gratis maand', `${day}14:30:00+01:00`, '&month=3', async (m) => {
      await m.see('de maand staat op Vandaag, zonder prijs', [/Al je 3 apps, gratis tot 18 januari/, /Geen betaalgegevens/], /€/); await m.tap(/^Begrepen$/); await m.see('en gaat weg', /Nog over vandaag/, /gratis tot/);
      await m.go('/settings/subscription'); await m.see('wat je nu hebt', [/Gratis tot 18 januari/, /Doe je niets, dan betaal je niets/]); await m.tap(/Bekijk de prijzen/);
      await m.see('de prijzen, en dat wachten niets kost', [/Eerder kopen levert je niets extra op/, /Eén keer betalen \| Geen abonnement \| € 24,99/, /Per maand \| Langer dan 8 maanden\? Betaal dan één keer\. \| € 2,99/, /Vandaag \| € 24,99 \| Daarna \| Niets/, /Niet nu/]);
      await m.tap(/^Per maand/, 'radio'); await m.see('per maand staat er wat er daarna komt', [/Vandaag \| € 2,99 \| Daarna \| € 2,99, elke maand/, /Betaal € 2,99 per maand/]); await m.tap(/^Eén keer betalen/, 'radio'); await m.tap(/^Betaal één keer € 24,99/);
      await m.see('en dan is het betaald', /Eén keer betaald/, /gratis tot/i); await m.go('/paywall'); await m.see('wie betaalde, ziet geen prijzen meer', /Je zit op Premium|Je hebt Premium/, /€/);
    }),
    walk('Van per maand naar één keer', `${day}14:30:00+01:00`, '&plan=monthly', async (m) => {
      await m.go('/paywall'); await m.see('eerst opzeggen, anders betaal je dubbel', [/Liever één keer betalen/, /anders betaal je dubbel/, /Beheren of opzeggen in Google Play/], /Betaal één keer €/);
    }),
    walk('Per maand, en opgezegd', `${day}14:30:00+01:00`, '&plan=canceled', async (m) => {
      await m.go('/settings/subscription'); await m.see('tot wanneer het loopt', /Opgezegd\. Premium blijft tot 10 januari/); await m.tap(/Liever één keer betalen/); await m.see('nu kan het', [/je betaalt niet dubbel/, /Betaal één keer € 24,99/]);
    }),
    walk('Een nieuwe klant', `${day}14:30:00+01:00`, '&onboarded=0&used=0', async (m) => {
      const steps = [
        ['welcome', /Traag wint\./, /Kom maar op/], ['reveal', /per dag op je telefoon/, /Wat is dat bij elkaar/], ['years', /Dat is \d+,\d jaar/, /Laat zien hoe/],
        ['moves', /Zo speel je het/, /Mijn apps kiezen/], ['apps', /3 aan.*De eerste maand bewaakt hij ze gratis, zonder betaalgegevens/, /Doorgaan/], ['deal', /Maak een afspraak met je schildpad/, /Afgesproken!/],
        ['shield', /Maak zijn schild vol|Zijn schild is vol/, /Doorgaan|Kom op|Verder/], ['widget', /Hij kan op je beginscherm wonen/, /Niet nu/], ['done', /Dit is Nitro\. Hij is niet snel\./, /We gaan beginnen/],
      ];
      for (const [step, says, button] of steps) { m.ok(`stap ${step}`, m.where() === `/onboarding/${step}`, m.where()); await m.see(`  ${says.source}`, says); if (step === 'done') await m.tap(/^Sushi$/, 'radio'); await m.tap(button); }
      await m.see('meteen Vandaag, met al je apps en zonder prijs', [/van je \d+ minuten/, /Al je 3 apps, gratis tot 21 januari/], [/€/, /Premium/, /is je gratis app/]); await m.open(IG); await m.see('het eerste schild', /Haal even adem/); await m.leave(/Ga |Iets anders doen/);
      await m.go('/race'); await m.see('en Sushi doet mee met de race', /Sushi \| Dat ben jij \| 5/);
      await m.open(TT); await m.see('en ook voor TikTok', /Haal even adem/);
    }, '/onboarding/welcome'),
    walk('Eigen ideeën', `${day}14:30:00+01:00`, '&plans=0', async (m) => {
      await m.go('/deal'); await m.tap(/\+ Regel toevoegen/); await m.tap(/En dan\?/); await m.wait(0.02); await m.tap(/^lezen$/, 'checkbox'); await m.p.getByPlaceholder(/Iets van jezelf/).fill('Gitaar spelen.'); await m.settle(); await m.tap(/Afgesproken!|Deze regel toevoegen/);
      await m.see('getypt en niet op de plus getikt telt ook', /Dan ga ik (lezen of gitaar spelen|gitaar spelen of lezen)/);
      await m.open(IG); await m.see('en het schild geeft het', /Ga (lezen|gitaar spelen)/);
    }),
    walk('De vraag op zondag', '2026-12-20T11:00:00+01:00', '&plans=0&agree=120&used=0', async (m) => {
      const t = await m.text(); m.ok('één vraag over je week', /Eén vraag over je week/i.test(t), t);
      await m.tap(/^(Ja|Nee|Dat klopt|Past)/); await m.see('beantwoord is beantwoord', /Vanaf morgen|Afgesproken|blijft/i); await m.go('/deal'); await m.go('/today'); await m.see('en dan is hij weg', /Nog over vandaag/, /Eén vraag over je week/i);
    }),
    walk('Vijf weken later, in de testapp', `${day}14:30:00+01:00`, '&days=0&used=0&game=0', async (m) => {
      await m.go('/week'); await m.see('op dag één nog geen schildje', /Je eerste schildje komt (morgen|na)/);
      await m.go('/more'); await m.tap(/Test: vijf weken later/, 'switch'); await m.go('/week'); await m.see('met de schakelaar een volle maand', [/dagen gelukt/, /koos je voor iets anders/]); await m.go('/race'); await m.see('en een race met prijzen', [/Rang \d+ van 10/, /Eerdere races/]);
    }),
    walk('Een konijnenhol', `${day}14:30:00+01:00`, '&holes=0', async (m) => {
      const site = async (host) => { await m.p.evaluate((h) => window.phone.browse(h), host); await m.settle(); }, hole = (name) => m.tap(name, 'switch');
      await m.go('/deal'); await m.see('Afspraak wijst de weg', [/Websites/, /De achterdeur staat nog open/]); await m.tap(/Websites/);
      await m.see('het strand met de holen', [/Konijnenholen/, /Tik op een hol\. Nitro gaat erop zitten/, /Hazen graven geen holen\. Hugo wel/, /Reddit/, /Twee diepe holen/]);
      await hole(/^Reddit dichtzetten/); await hole(/^Pinterest dichtzetten/); await m.see('twee tegelijk', /Nitro zit op 2 holen tegelijk/);
      await m.open('com.android.chrome'); await site('www.nu.nl'); await m.see('een andere site: niets', /Konijnenholen/, /Haal even adem|Nitro zit erop\./);
      await site('www.reddit.com'); await m.see('daar zit hij', [/reddit\.com/, /Konijnenhol, dicht/, /Nitro zit erop\./, /En Hugo zit er nog in/, /Noodgeval/, /Nieuw tabblad/]);
      m.ok('toch openen kan nog niet', await m.p.getByRole('button', { name: /Toch openen/ }).last().isDisabled(), 'al te tikken');
      await m.tap(/Nieuw tabblad/); await m.go('/settings/sites'); await m.see('een leeg tabblad: hij is weg', /Hugo wel|holen tegelijk/, /Nitro zit erop\./);
      await m.wait(1); await site('old.reddit.com'); await m.see('ook op een ander adres van die site', [/reddit\.com/, /Nitro zit erop\./]); await m.wait(0.3); await m.tap(/Toch openen/);
      await m.wait(1); await site('www.nu.nl'); await site('www.reddit.com'); await m.see('tien minuten lang open', /./, /Nitro zit erop\./); await site('www.nu.nl'); await m.wait(10); await site('www.reddit.com'); await m.see('en dan zit hij er weer', /Nitro zit erop\./); await m.leave(/Iets anders doen/);
      await m.go('/settings/sites'); await hole(/^Reddit dichtzetten/); await m.wait(1); await m.open('com.android.chrome'); await site('www.reddit.com'); await m.see('hij is opgestaan: geen schild', /./, /Nitro zit erop\./);
      await m.go('/settings/sites'); await m.tap(/Zelf een site dichtzetten/); await m.see('een eigen hol', /Waar blijf jij altijd hangen\?/); await m.p.getByPlaceholder('voorbeeld.nl').fill('hallo'); await m.tap(/Zet deze site dicht/); await m.see('dat is geen adres', /Dat is nog geen adres/);
      await m.p.getByPlaceholder('voorbeeld.nl').fill('https://www.marktplaats.nl/q/fiets'); await m.tap(/Zet deze site dicht/); await m.see('hij zit erop', [/marktplaats\.nl/, /Nitro zit op 2 holen tegelijk/]);
      await m.open('com.android.chrome'); await site('www.marktplaats.nl'); await m.see('en hij doet het', [/marktplaats\.nl/, /Nitro zit erop\./]);
    }),
    walk('De achterdeur', `${day}14:30:00+01:00`, '&plans=0', async (m) => {
      const site = async (host) => { await m.p.evaluate((h) => window.phone.browse(h), host); await m.settle(); };
      await m.open('com.android.chrome'); await site('www.tiktok.com'); await m.see('hij staat nog open: geen schild', /./, /Haal even adem/);
      await m.go('/settings/sites'); await m.see('het aanbod', /tiktok\.com|instagram\.com/); await m.tap(/Achterdeur dicht/, 'switch'); await m.see('dicht, met uitleg', /In je browser geldt nu dezelfde afspraak, met dezelfde minuten/);
      await m.wait(1); await site('www.nu.nl'); await site('www.tiktok.com'); await m.see('hetzelfde schild als bij de app', [/tiktok\.com/, /Haal even adem/, /Nog 37 minuten vandaag/, /Dit is de achterdeur\. Nitro was er eerder\./, /Nieuw tabblad/]);
      await m.wait(0.15); await m.tap(/Open voor 10 min/); await m.wait(5); await m.open(TT); await m.go('/today'); await m.see('van de site naar de app: geen nieuw schild', /Nog over vandaag/, /Haal even adem/);
      await m.home(); await m.see('de minuten op de site tellen mee', [/TikTok \| (21|22) min/, /3[12] min \| van je 90/]);
      await m.wait(2); await m.open('com.android.chrome'); await site('www.instagram.com'); await m.see('de site van een andere app heeft zijn eigen schild', [/instagram\.com/, /Haal even adem/]); await m.wait(0.15); await m.tap(/Open voor 10 min/); await m.wait(10.1);
      await m.see('ook daar komt hij na tien minuten', [/10 minuten achter elkaar/, /Nog 2[12] minuten vandaag/]); await m.tap(/Nieuw tabblad/); await m.go('/today'); await m.wait(5); await m.see('op een nieuw tabblad telt niets', /2[12] min \| van je 90/);
    }),
    walk('Een diep hol, met een slot', `${day}14:30:00+01:00`, '&holes=0', async (m) => {
      const site = async (host) => { await m.p.evaluate((h) => window.phone.browse(h), host); await m.settle(); };
      await m.go('/settings/sites'); await m.tap(/Goksites dichtzetten/, 'switch'); await m.see('hij zit erop, en er kan een slot op', [/Slot erop\?/, /Om twee uur ’s nachts misschien niet/, /Praat met iemand/]);
      await m.tap(/Zet 30 dagen vast/); await m.see('het slot zit erop', [/Op slot tot/, /Nitro blijft zitten, wat je ook tikt/]);
      await m.tap(/Goksites dichtzetten/, 'switch'); await m.see('een tik doet nu niets', [/Op slot tot/, /Nitro blijft zitten/]);
      await m.open('com.android.chrome'); await site('www.bet365.com'); await m.see('het schild noemt de site niet', [/Nitro zit erop\./, /Op slot tot/, /Praat met iemand/, /Nieuw tabblad/], /bet365|Noodgeval|Toch openen/i); await m.leave(/Iets anders doen/);
      await m.go('/settings/sites'); await m.tap(/Vraag of hij opstaat/); await m.see('dat duurt een dag', [/Nitro staat op\. Hij is klaar op/, /Blijf toch maar zitten/]); await m.wait(60 * 24 + 1); await m.go('/deal'); await m.go('/settings/sites'); await m.see('en dan is hij eraf', /Twee diepe holen/, /Op slot tot/);
    }),
    walk('De sleutel van een vriend', `${day}14:30:00+01:00`, '&friend=Sam', async (m) => {
      await m.go('/pause/site-key?demo=1'); await m.see('vraag Sam om je sleutel', [/Echt nodig\?/, /Stuur Sam een bericht/, /Met de sleutel gaat het slot eraf/]);
      // On the boxes themselves, as a thumb would: the field lies over them, and the next digit always comes last.
      const field = m.p.getByLabel('Typ de sleutel van Sam, 6 cijfers'), at = await field.boundingBox(); const box = async (i) => { await m.p.mouse.click(at.x + (at.width / 6) * (i + 0.5), at.y + at.height / 2); await m.settle(); };
      await m.p.getByText('Echt nodig?').click(); await box(4); await m.p.keyboard.type('12'); await m.settle(); await m.see('twee cijfers in de vakjes', /\| 1 \| 2 \|/);
      await box(0); await m.p.keyboard.type('3'); await m.settle(); await m.see('het volgende komt achteraan', /\| 1 \| 2 \| 3 \|/);
      await m.p.keyboard.type('456'); await m.settle(); await m.see('de verkeerde sleutel', /Dat is niet de sleutel\. Nog 4 pogingen/, /Het slot is eraf/);
      await field.fill('Je sleutel is 482 913, sterkte!'); await m.settle(); await m.see('geplakt uit het bericht van Sam', /Het slot is eraf\./);
    }),
    walk('Alles verwijderen', `${day}14:30:00+01:00`, '&name=Flash&skin=coral', async (m) => {
      await m.go('/more'); await m.tap(/Alles verwijderen/); await m.settle(); const t = await m.text(); m.ok('weer bij het begin', /Traag wint\.|Alles verwijderen/.test(t), t);
    }),
  ]);
  await b.close(); srv.close(); console.log(`\n${bad ? `${bad} van de ${n} FOUT` : `alle ${n} goed`}`); process.exit(bad ? 1 : 0);
})();
