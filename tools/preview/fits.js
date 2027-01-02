// node tools/preview/fits.js <dist> [part of a route, or several with commas]
// Opens the screens of the browser build on phones of three sizes, with a status bar at
// the top and Android's own three buttons at the bottom, and says where the main button
// is out of sight, anything you can tap is hidden behind those buttons, the breath on a
// shield is not in sight, or a text is cut off with three dots. The shields are looked at
// on two more phones: a Galaxy S of 360 x 780, and one a little shorter. IN=en for the
// English app. A browser has
// no such bar, so ordinary pictures never show this (found on a real Android, 2026-12-27).
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const [, , DIST, only = ''] = process.argv;
const OUT = process.env.OUT;
const TOP = 28, BOTTOM = 48;
const SIZES = [[360, 640], [384, 789], [412, 915]];
const SHIELDS = [...SIZES, [360, 740], [360, 780]];
const LANGUAGE = process.env.IN || 'nl';
const Q = `lang=${LANGUAGE}&apps=3&premium=1`;
const FIRST = `lang=${LANGUAGE}&apps=3&onboarded=0`;
const ROUTES = [
  ...['welcome', 'access', 'reveal', 'years', 'moves', 'apps', 'deal', 'shield', 'widget', 'done'].map((r) => [`/onboarding/${r}`, ['deal', 'shield', 'widget', 'done'].includes(r) ? `${FIRST}&chosen=1&detect=0` : FIRST]),
  ['/today', Q], ['/deal', Q], ['/race', Q], ['/week', Q], ['/more', Q], ['/deal?rules=1', `${Q}&rules=1`], ['/plans', Q], ['/plan', Q], ['/day', Q], ['/health', Q], ['/how', Q], ['/value', Q], ['/shields', Q],
  ['/today?news=1', `${Q}&news=1`], ['/week-story', Q],
  // The first day: nothing to look back on yet.
  ...['today', 'race', 'week', 'day', 'value'].map((r) => [`/${r}?days=0`, `${Q}&days=0&game=0`]),
  // The free month, the day it is over, and both ways to pay.
  ...['/paywall', '/today', '/more', '/settings/subscription'].flatMap((r) => ['month=3', 'free=1', 'plan=monthly', 'plan=canceled'].map((who) => [`${r}?${who}`, Q])),
  ['/paywall', Q], ['/onboarding/apps?month=3', FIRST], ['/onboarding/apps?free=1', FIRST],
  ...['ask', 'moreFirst', 'more', 'extra', 'used', 'own', 'times', 'night', 'plan', 'quiet', 'done', 'never', 'often'].map((d) => [`/pause/deal?demo=${d}`, `${Q}&instead=read,walk`]),
  // With the longest idea under the button ("Phones in a pile. Who grabs first, pays."): the second one of the first thing, so two taps on "Another idea".
  ...['ask', 'more', 'extra', 'own', 'night'].map((d) => [`/pause/deal?demo=${d}&long=1`, `${Q}&instead=friends,call`, 2]),
  ['/settings/legal?page=privacy', Q], ['/settings/legal?page=terms', Q],
  // The rabbit holes: open, closed with a lock on the deep ones, and their shields. (A long address shrinks on Android; a browser cuts it off.) The back door has the shield of its app.
  ['/settings/sites?closed=1', `${Q}&holes=reddit.com,nu.nl&door=1`], ['/settings/sites?key=1', `${Q}&friend=Sam`],
  ['/pause/site?demo=1', Q], ['/pause/site-blocked?demo=1&category=gambling', Q], ['/pause/site-blocked?demo=1&key=1', `${Q}&friend=Sam`],
  ...['ask', 'more', 'used', 'night'].map((d) => [`/pause/deal?demo=${d}&site=instagram.com`, Q]),
  ...['about', 'age', 'apps', 'language', 'library', 'oem', 'permissions', 'site-key', 'sites', 'subscription', 'time-back', 'widgets'].map((r) => [`/settings/${r}`, Q]),
].filter((r) => only.split(',').some((part) => r[0].includes(part)));
const types = { '.js': 'text/javascript', '.html': 'text/html', '.ttf': 'font/ttf', '.png': 'image/png', '.json': 'application/json', '.css': 'text/css' };
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(req.url.split('?')[0]);
  let f = path.join(DIST, p);
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(DIST, 'index.html');
  res.writeHead(200, { 'content-type': types[path.extname(f)] ?? 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
(async () => {
  await new Promise((r) => server.listen(0, r));
  const port = server.address().port;
  const b = await chromium.launch();
  const jobs = ROUTES.flatMap(([route, q, taps = 0]) => (route.startsWith('/pause/') ? SHIELDS : SIZES).map(([w, h]) => ({ route, q, taps, w, h })));
  const wrong = [];
  let done = 0;
  if (OUT) fs.mkdirSync(OUT, { recursive: true });
  async function worker() {
    for (let j = jobs.shift(); j; j = jobs.shift()) {
      const ctx = await b.newContext({ viewport: { width: j.w, height: j.h }, locale: 'nl-NL', timezoneId: 'Europe/Amsterdam', reducedMotion: 'reduce' });
      const page = await ctx.newPage();
      const cdp = await ctx.newCDPSession(page);
      await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: TOP, topMax: TOP, bottom: BOTTOM, bottomMax: BOTTOM, left: 0, leftMax: 0, right: 0, rightMax: 0 } });
      await page.clock.setFixedTime(new Date('2026-12-21T14:30:00'));
      await page.goto(`http://localhost:${port}${j.route}${j.route.includes('?') ? '&' : '?'}${j.q}`);
      await page.waitForTimeout(1500);
      for (let n = 0; n < j.taps; n++) { await page.getByRole('button', { name: /^(Another idea|Een ander idee)$/ }).click({ timeout: 5000 }); await page.waitForTimeout(250); }
      const found = await page.evaluate(({ edge }) => {
        const out = [];
        const scrolls = (el) => { for (let e = el.parentElement; e; e = e.parentElement) { const s = getComputedStyle(e); if ((s.overflowY === 'auto' || s.overflowY === 'scroll') && e.scrollHeight > e.clientHeight + 1) return e; } return null; };
        const name = (el) => (el.getAttribute('aria-label') || el.innerText || '?').split('\n')[0].slice(0, 44);
        const all = [...document.querySelectorAll('[role=button],[role=tab],[role=switch],[role=radio],[role=checkbox],a')].filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && el.checkVisibility({ opacityProperty: true, visibilityProperty: true }); });
        const inset = getComputedStyle(document.documentElement).getPropertyValue('--x');
        const mains = all.filter((el) => el.querySelector('svg linearGradient') && el.getBoundingClientRect().height >= 48 && el.getBoundingClientRect().width > innerWidth * 0.6 && !el.querySelector('[role=button]'));
        // The dark backdrop of a sheet covers the whole screen on purpose.
        for (const el of all) { const r = el.getBoundingClientRect(); if (r.height >= innerHeight - 1) continue; if (r.bottom > edge + 1 && !scrolls(el)) out.push(`achter de knoppen van Android: ${name(el)} (${Math.round(r.bottom - edge)})`); }
        for (const el of mains) { const r = el.getBoundingClientRect(); if (scrolls(el) && r.bottom > edge + 1) out.push(`hoofdknop pas na scrollen: ${name(el)} (${Math.round(r.bottom - edge)})`); }
        // What tells how long the breath still takes, above the buttons of the shield.
        for (const el of document.querySelectorAll('[role=timer]')) { const s = scrolls(el); const r = el.getBoundingClientRect(); if (s && r.bottom > s.getBoundingClientRect().bottom + 1) out.push(`het ademen valt achter de knop (${Math.round(r.bottom - s.getBoundingClientRect().bottom)})`); }
        // Text that is cut off with three dots.
        for (const el of document.querySelectorAll('div,span')) {
          const s = getComputedStyle(el);
          if (!(s.textOverflow === 'ellipsis' || (s.webkitLineClamp && s.webkitLineClamp !== 'none'))) continue;
          if (!el.innerText || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
          if (el.scrollWidth > el.clientWidth + 1 || (s.whiteSpace !== 'nowrap' && el.scrollHeight > el.clientHeight + 6)) out.push(`afgekapt: ${el.innerText.slice(0, 60)}`);
        }
        // And at the very end of the scrolling part, the last thing must be free.
        for (const s of new Set(all.map(scrolls).filter(Boolean))) { s.scrollTop = s.scrollHeight; }
        for (const el of all) { const r = el.getBoundingClientRect(); if (r.bottom > edge + 1 && scrolls(el)) out.push(`ook na scrollen niet vrij: ${name(el)} (${Math.round(r.bottom - edge)})`); }
        void inset;
        return out;
      }, { edge: j.h - BOTTOM });
      if (OUT) { await page.evaluate(() => { for (const e of document.querySelectorAll('div')) if (e.scrollTop) e.scrollTop = 0; }); await page.screenshot({ path: `${OUT}/${j.w}x${j.h}_${j.route.replace(/[^a-z]+/gi, '_')}.png` }); }
      for (const f of found) wrong.push(`${j.w}×${j.h} ${j.route}: ${f}`);
      done++;
      await ctx.close();
    }
  }
  await Promise.all(Array.from({ length: 4 }, worker));
  await b.close(); server.close();
  console.log(wrong.length ? wrong.sort().join('\n') : 'alles vrij');
  console.log(`${done} schermen bekeken, ${wrong.length} opmerkingen`);
})().catch((e) => { console.error(e); process.exit(1); });
