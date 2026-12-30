/**
 * Walks through the built website like a visitor, on three widths and in both languages.
 *   node site/build.js && NODE_PATH=$(npm root -g) node site/check.js [folder for pictures]
 * It looks for: sideways scrolling, script errors, requests to another server, cookies, dead links, small buttons, the same prices as the app, the shield,
 * the sentence, the rabbit holes and the key.
 */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const { lockCode } = require('./key-code.js'), PRICES = require('../src/data/prices.json');
const DIST = path.join(__dirname, 'dist'), SHOTS = process.argv[2], bad = []; let good = 0;
const ok = (what, yes) => { if (yes) good++; else { bad.push(what); console.log('FOUT', what); } };
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.webp': 'image/webp' };
const csp = /Content-Security-Policy: (.*)/.exec(fs.readFileSync(path.join(DIST, '_headers'), 'utf8'))[1];
/** The same addresses as Cloudflare Pages: /nl/key is nl/key.html. */
const srv = http.createServer((q, r) => {
  const p = decodeURIComponent(q.url.split('?')[0]), f = [p, `${p}.html`, path.join(p, 'index.html')].map((x) => path.join(DIST, x)).find((x) => fs.existsSync(x) && fs.statSync(x).isFile());
  r.writeHead(f ? 200 : 404, { 'content-type': types[path.extname(f ?? '.html')] ?? 'text/plain', 'content-security-policy': csp }); fs.createReadStream(f ?? path.join(DIST, '404.html')).pipe(r);
});
const SALT = 'AbCdEfGhIjKlMnOpQrSt_-';
(async () => {
  await new Promise((r) => srv.listen(0, r)); const at = `http://localhost:${srv.address().port}`, b = await chromium.launch();
  const jobs = [360, 768, 1280].flatMap((w) => ['', '/nl'].map((l) => [w, l]));
  await Promise.all([0, 1, 2].map(async () => { for (let j = jobs.shift(); j; j = jobs.shift()) {
    const [w, l] = j, name = `${l.slice(1) || 'en'}-${w}`;
    const ctx = await b.newContext({ viewport: { width: w, height: w < 500 ? 740 : 860 }, permissions: ['clipboard-read', 'clipboard-write'] }), p = await ctx.newPage(); p.setDefaultTimeout(12000);
    p.on('pageerror', (e) => ok(`${name}: ${e.message}`, false)); p.on('console', (m) => m.type() === 'error' && ok(`${name}: ${m.text()}`, false));
    p.on('request', (q) => { if (!q.url().startsWith(at) && !q.url().startsWith('data:')) ok(`${name}: vraagt iets op bij ${q.url()}`, false); });
    for (const page of ['/', '/privacy', '/terms', `/key#s=${SALT}`]) {
      await p.goto(`${at}${l}${page}`); await p.evaluate(() => document.fonts.ready);
      const see = await p.evaluate(() => ({ wide: document.documentElement.scrollWidth - innerWidth, h1: document.querySelectorAll('h1').length, links: [...document.querySelectorAll('a[href^="/"]')].map((a) => a.getAttribute('href')),
        small: [...document.querySelectorAll('button,summary,header a,footer a')].filter((e) => e.offsetParent && e.getBoundingClientRect().height < 48).map((e) => e.textContent.trim()),
        out: [...document.querySelectorAll('h1,h2,h3,p,li,button,dt,dd')].filter((e) => { const r = e.getBoundingClientRect(); return e.offsetParent && !e.closest('.sr') && !e.matches('.app') && (r.right > innerWidth + 1 || r.left < -1 || e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline'); }).map((e) => e.textContent.trim().slice(0, 40)) }));
      ok(`${name}${page}: schuift opzij (${see.wide})`, see.wide <= 0); ok(`${name}${page}: ${see.h1} koppen h1`, page.startsWith('/key') || see.h1 === 1);
      if (page === '/') { const t = await p.evaluate(() => document.body.textContent.replace(/\u00a0/g, ' ')); for (const n of Object.values(PRICES)) { const price = l ? `€ ${n.toFixed(2).replace('.', ',')}` : `€${n.toFixed(2)}`; ok(`${name}: de prijs ${price} ontbreekt`, t.includes(price)); } ok(`${name}: een gat in de tekst`, !/\{(once|monthly)\}/.test(t)); }
      ok(`${name}${page}: te kleine knop ${see.small}`, !see.small.length); ok(`${name}${page}: valt buiten beeld ${see.out}`, !see.out.length);
      for (const link of new Set(see.links)) ok(`${name}${page}: dode link ${link}`, (await p.request.get(at + link)).status() === 200);
      if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await p.evaluate(async () => { for (const i of document.images) { i.loading = 'eager'; await i.decode(); } }); await p.screenshot({ path: path.join(SHOTS, `${name}${page.split('#')[0].replace('/', '-')}.png`), fullPage: true }); }
    }
    // The key: the same link shows the same key, the lock code fits it, and another link has another key.
    const key = async () => (await p.locator('.digits').textContent()).replace(' ', ''), first = await key();
    const sha = (x) => require('crypto').webcrypto.subtle.digest('SHA-256', x);
    ok(`${name}: sleutel ${first}`, /^\d{6}$/.test(first)); ok(`${name}: slotcode past`, (await p.locator('.code').textContent()) === (await lockCode(SALT, first, sha)));
    await p.evaluate(() => { const was = navigator.clipboard.writeText.bind(navigator.clipboard); navigator.clipboard.writeText = (x) => { self.copied = x; return was(x); }; });
    await p.click('.copyCode'); ok(`${name}: kopieert de slotcode`, (await p.evaluate(() => self.copied)) === (await p.locator('.code').textContent()));
    await p.reload(); await p.waitForFunction(() => document.querySelector('.digits').textContent); ok(`${name}: zelfde link, zelfde sleutel`, (await key()) === first);
    await p.goto(`${at}${l}/key`); await p.reload(); ok(`${name}: zonder link geen sleutel`, await p.locator('.none').isVisible() && !(await p.locator('.whole').isVisible()));
    // The shield, for real: eight seconds, then both ways out.
    await p.goto(`${at}${l}/`); await p.click('.demo .app'); const t0 = Date.now(); ok(`${name}: ademen`, await p.locator('[data-at=breathe]').isVisible());
    await p.click('.say .apps'); await p.click('.say .apps'); await p.click('.say .total'); const said = await p.locator('.say p').textContent(); ok(`${name}: zin "${said}"`, /TikTok 45/.test(said) && !/ in all|samen/.test(said));
    // The rabbit holes: one is closed already, a tap closes the others, and another tap opens them.
    const holes = p.locator('.hole'), shut = () => p.locator('.hole[aria-pressed=true]').count(), says = () => p.locator('.said').textContent();
    ok(`${name}: zes holen, een dicht`, (await holes.count()) === 6 && (await shut()) === 1); const before = await says();
    await holes.nth(0).click(); ok(`${name}: twee holen dicht: "${await says()}"`, (await shut()) === 2 && /2/.test(await says()));
    for (const i of [1, 3, 4, 5]) await holes.nth(i).click(); ok(`${name}: alles dicht: "${await says()}"`, (await shut()) === 6 && !/\d/.test(await says()));
    for (let i = 0; i < 6; i++) await holes.nth(i).click(); ok(`${name}: alles weer open: "${await says()}"`, (await shut()) === 0 && (await says()) !== before);
    await p.waitForSelector('[data-at=choose]', { state: 'visible' }); const took = Date.now() - t0; ok(`${name}: ademen duurde ${took} ms`, took > 7500 && took < 10500);
    await p.click('[data-go=won]'); ok(`${name}: weggelopen`, await p.locator('[data-at=won]').isVisible());
    await p.evaluate(() => scrollTo(0, 1e6)); await p.waitForTimeout(250);
    const race = await p.evaluate(() => ['.hare', '.nitro'].map((s) => document.querySelector(`.track ${s}`).getBoundingClientRect().left)); ok(`${name}: Nitro wint (${race})`, race[1] > race[0]);
    ok(`${name}: geen cookies`, (await ctx.cookies()).length === 0);
    await p.emulateMedia({ reducedMotion: 'reduce' }); ok(`${name}: alles staat stil`, (await p.evaluate(() => document.getAnimations().length)) === 0 && !(await p.locator('.track').isVisible()));
    await ctx.close();
  } }));
  await b.close(); srv.close(); console.log(`${good} goed, ${bad.length} fout`); process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
