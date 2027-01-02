// node tools/preview/flash.js <dist> [part of a route, or several with commas]
// Opens the screens on a phone that takes its time to read the screen time, and says which words were there at first and gone
// when the numbers came in. Most of that is fine ("0 min" that becomes "53 min" is not: it is untrue for a moment). Found on
// 2027-01-02: Week said "Almost. Your time back shows up tomorrow" to someone with hours of it. IN=en for the English app.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const [, , DIST, only = ''] = process.argv;
const Q = `lang=${process.env.IN || 'nl'}&apps=3&premium=1&slow=${process.env.SLOW || 1500}`;
const ROUTES = [
  ...['today', 'deal', 'race', 'week', 'more', 'plans', 'plan', 'day', 'health', 'value', 'shields', 'week-story', 'paywall'].map((r) => [`/${r}`, Q]),
  ['/today?free=1', `${Q}&premium=0&free=1`], ['/paywall?month=3', `${Q}&premium=0&month=3`], ['/week?days=0', `${Q}&days=0`],
  ...['ask', 'used', 'night'].map((d) => [`/pause/deal?demo=${d}`, Q]), ['/pause/site?demo=1', Q], ['/pause/site-blocked?demo=1&category=gambling', Q],
  ...['apps', 'library', 'permissions', 'sites', 'subscription', 'time-back', 'widgets'].map((r) => [`/settings/${r}`, Q]),
].filter((r) => only.split(',').some((part) => r[0].includes(part)));
const types = { '.js': 'text/javascript', '.html': 'text/html', '.ttf': 'font/ttf', '.png': 'image/png', '.json': 'application/json', '.css': 'text/css' };
const server = http.createServer((req, res) => {
  let f = path.join(DIST, decodeURIComponent(req.url.split('?')[0]));
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(DIST, 'index.html');
  res.writeHead(200, { 'content-type': types[path.extname(f)] ?? 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
(async () => {
  await new Promise((r) => server.listen(0, r));
  const b = await chromium.launch(), jobs = [...ROUTES];
  async function worker() {
    for (let j = jobs.shift(); j; j = jobs.shift()) {
      const ctx = await b.newContext({ viewport: { width: 384, height: 1600 }, locale: 'nl-NL', timezoneId: 'Europe/Amsterdam', reducedMotion: 'reduce' }), page = await ctx.newPage();
      await page.clock.setFixedTime(new Date('2026-12-21T14:30:00'));
      // Every text on the screen, ten times a second, from the very first picture.
      await page.addInitScript(() => {
        window.seen = new Map();
        const words = () => { const out = new Set(); if (!document.body) return out; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); for (let t = w.nextNode(); t; t = w.nextNode()) { const e = t.parentElement; if (t.data.trim() && !['SCRIPT', 'STYLE', 'NOSCRIPT'].includes(e.tagName) && e.checkVisibility({ opacityProperty: true })) out.add(t.data.trim()); } return out; };
        window.words = words; setInterval(() => { for (const x of words()) window.seen.set(x, (window.seen.get(x) ?? 0) + 1); }, 100);
      });
      await page.goto(`http://localhost:${server.address().port}${j[0]}${j[0].includes('?') ? '&' : '?'}${j[1]}`, { timeout: 60000 });
      await page.waitForTimeout(Number(process.env.SLOW || 1500) * 2 + 4000);
      const gone = await page.evaluate(() => { const now = window.words(); return [...window.seen].filter(([x]) => !now.has(x)).map(([x, n]) => `"${x.slice(0, 70)}" (${n / 10} s)`); });
      const now = await page.evaluate(() => [...window.words()].length);
      console.log(`${j[0]}  ${now} teksten${gone.length ? `\n    eerst, en daarna weg: ${gone.join(' | ')}` : '  niets verandert'}`); await ctx.close();
    }
  }
  await Promise.all(Array.from({ length: Number(process.env.AT_ONCE ?? 3) }, worker)); await b.close(); server.close();
})();
