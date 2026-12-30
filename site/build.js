/**
 * The website: home, privacy, terms and /key, in English (/) and Dutch (/nl). Plain files, no framework, nothing from another server.
 *   node site/build.js              → site/dist, to put online
 *   node site/build.js --preview    → site/dist/preview.html, the whole site in one file, to show Geoff
 * Words: site/words.js. Privacy and terms: src/data/legal.json. Drawings: marketing/kit.js. Pictures of the app: site/pictures (marketing/screens.js, 760 wide).
 */
const fs = require('fs'), path = require('path');
const { ROOT, load, SKINS, pose, thing, slab, cloud, COLORS: C } = require('../marketing/kit.js');
const WORDS = require('./words.js'), LEGAL = require('../src/data/legal.json'), PRICES = require('../src/data/prices.json'), NL = require('../src/i18n/nl.json');
const { WEBSITE, CONTACT_EMAIL, APP_DOWNLOAD_URL } = load(path.join(ROOT, 'src/config/contact.ts'));
const PREVIEW = process.argv.includes('--preview'), OUT = path.join(__dirname, 'dist');
const read = (f) => fs.readFileSync(path.join(__dirname, f), 'utf8');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const json = (o) => `<script type="application/json" class="words">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;

/** Where a page lives: "/nl/key" online, "#nl-key" in the preview. */
const PAGES = ['home', 'privacy', 'terms', 'key'];
const to = (lang, page) => PREVIEW ? `#${lang}-${page}` : `${lang === 'nl' ? '/nl' : ''}/${page === 'home' ? '' : page}`;
const uri = (f, type) => `data:${type};base64,${fs.readFileSync(path.join(__dirname, f)).toString('base64')}`;
const picture = (lang, name) => PREVIEW ? uri(`pictures/${lang}/${name}.webp`, 'image/webp') : `/pictures/${lang}/${name}.webp`;
const flipped = (lang) => (lang === 'nl' ? 'en' : 'nl');

/** The ten ranks, with the shell that comes with each (src/game/rules.ts). */
const RANKS = [['Little egg', 'classic'], ['Hatchling', 'sand'], ['Beachcomber', 'coral'], ['Wave rider', 'ocean'], ['Reef guard', 'sunset'], ['Current swimmer', 'forest'], ['Shield keeper', 'berry'], ['Deep-sea hero', 'night'], ['Island chief', 'rose'], ['Legend', 'gold']];
for (const [, skin] of RANKS) if (!SKINS[skin]) throw new Error(`no skin ${skin}`);

const wave = (color, d = 'M0 40Q90 4 180 40T360 40T540 40T720 40T900 40T1080 40T1260 40T1440 40V80H0Z') => `<svg class="wave" viewBox="0 0 1440 80" preserveAspectRatio="none" aria-hidden="true"><path d="${d}" fill="${color}"/></svg>`;
const dune = (color) => wave(color, 'M0 46C260 4 520 60 820 34S1260 6 1440 40V80H0Z');
const stars = Array.from({ length: 46 }, (_, i) => `<i style="left:${((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1 * 100 | 0}%;top:${((Math.sin(i * 78.233) * 24634.6345) % 1 + 1) % 1 * 92 | 0}%;opacity:${(0.25 + ((i * 7) % 6) / 10).toFixed(2)}"></i>`).join('');
const brand = (lang) => `<a class="brand" href="${to(lang, 'home')}">${pose('peek', 40)}<span>Protec<b>turtle</b></span></a>`;
const head = (t, page) => `<header>${brand(t.lang)}<a class="lang" lang="${flipped(t.lang)}" hreflang="${flipped(t.lang)}" href="${to(flipped(t.lang), page)}">${t.other}</a></header>`;
const foot = (t, page) => `<footer>${brand(t.lang)}<nav>${page === 'home' ? '' : `<a href="${to(t.lang, 'home')}">${t.foot.home}</a>`}<a href="${to(t.lang, 'privacy')}">${t.foot.privacy}</a><a href="${to(t.lang, 'terms')}">${t.foot.terms}</a>${CONTACT_EMAIL ? `<a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>` : ''}${PREVIEW ? `<a href="${to(t.lang, 'key')}">/key</a>` : ''}</nav><p>${t.foot.made}</p></footer>`;
const screen = (lang, name, alt, dark = false) => `<div class="phone${dark ? ' dark' : ''}"><img src="${picture(lang, name)}" width="760" height="1600" loading="lazy" alt="${esc(alt)}"></div>`;

/** A drawing that is on the page many times: drawn once, used by name. */
const once = (id, svg) => svg.replace(/^<svg [^>]*?viewBox="([^"]+)"[^>]*>/, `<symbol id="${id}" viewBox="$1">`).replace(/<\/svg>\s*$/, '</symbol>');
/** What Hugo holds up: no real sites here, so no real logos either. */
const TILES = [
  ['#30BEA4', 'M14 22h32l-3 26H17zM22 22v-4a8 8 0 0 1 16 0v4'], ['#F2736A', 'M12 14h36v24H28l-10 9v-9h-6z'], ['#A47BEF', 'M23 15l22 15-22 15z'],
  ['#D9743A', 'M8 30c10-15 34-15 44 0c-10 15-34 15-44 0zM30 24a6 6 0 1 0 .01 0z'], ['#1F62C4', 'M30 10a20 20 0 1 0 .01 0zM22 24v4M38 24v4M20 36c5 7 15 7 20 0'], ['#0B7A6E', 'M20 12h20v12a10 10 0 0 1-20 0zM20 16h-8c0 8 3 11 8 11M40 16h8c0 8-3 11-8 11M30 34v9M21 48h18'],
];
/** The beach with the rabbit holes: a tap, and Nitro sits on it, like in the app (src/holes/Hole.tsx). One is closed already, so you see what it does. */
function holes(t) {
  const h = t.holes, id = (x) => `${t.lang}-${x}`, use = (x) => `<svg><use href="#${id(x)}"/></svg>`;
  const hole = (name, i) => `<li><button type="button" class="hole" aria-pressed="${i === 2}" aria-label="${esc(h.close.replace('{hole}', name))}"><span class="art" aria-hidden="true">${use('hole')}<span class="win"><span class="hugo">${use('ears')}<span class="tile" style="background:${TILES[i][0]}"><svg viewBox="0 0 60 60"><path d="${TILES[i][1]}" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg></span>${use('paws')}</span></span>${use('rim')}<span class="sit">${use('sit')}</span></span><b>${name}</b></button></li>`;
  return `<section class="holes">${json(h.said)}
  <svg class="kit" aria-hidden="true">${once(id('hole'), thing('hole', 240))}${once(id('ears'), thing('ears', 240))}${once(id('paws'), thing('paws', 240))}${once(id('rim'), thing('holeRim', 240))}${once(id('sit'), pose('sit', 240))}</svg>
  <div class="in two"><div><h2>${h.h}</h2><p>${h.p}</p></div><div><ul class="dig">${h.list.map(hole).join('')}</ul><p class="said" aria-live="polite">${h.said[1]}</p></div></div>
  <div class="in two back"><div class="door" aria-hidden="true">${thing('door', 260)}${pose('sit', 230)}</div><div><h3>${h.doorH}</h3><p>${h.doorP}</p></div></div>
  ${wave('#5B5690')}
</section>`;
}
function home(t) {
  const d = t.demo, m = t.money, go = (step, cls, label) => `<button type="button" class="${cls}" data-go="${step}">${label}</button>`;
  const at = (step, inner) => `<div data-at="${step}" tabindex="-1"${step === 'home' ? '' : ' hidden'}>${inner}</div>`;
  const euro = (n) => (t.lang === 'nl' ? `€&nbsp;${n.toFixed(2).replace('.', ',')}` : `€${n.toFixed(2)}`);
  const card = ([name, forWhat, list], cls) => `<div class="card ${cls}"><h3>${name}</h3><p>${forWhat}</p><ul>${list.map((x) => `<li>${x.replace('{once}', euro(PRICES.lifetime)).replace('{monthly}', euro(PRICES.monthly))}</li>`).join('')}</ul></div>`;
  return `
<section class="hero">
  <div class="sky" aria-hidden="true">${cloud(300, '#fff')}${cloud(210, '#fff')}${cloud(260, '#fff')}</div>
  <div class="sea" aria-hidden="true">${wave('#A5E3EA')}${wave('#7ED7E8')}</div><div class="beach" aria-hidden="true">${dune(C.sand)}</div>
  <div class="hare" aria-hidden="true">${pose('hareRun', 200)}</div>
  <div class="in"><div class="big"><h1>${t.hero.h}</h1><p>${t.hero.p}</p>
    ${APP_DOWNLOAD_URL ? `<a class="lime" href="${APP_DOWNLOAD_URL}">Google Play</a>` : `<div class="soon"><b>${t.hero.soon}</b><span>${t.hero.soonP}</span></div>`}</div>
  <div class="duo" aria-hidden="true">${slab(800)}${pose('meh', 700)}</div></div>
</section>
<section class="try">
  <div class="in two"><div><h2>${d.h}</h2><p>${d.p}</p></div>
  <div class="phone"><div class="demo" aria-live="polite">${json({ in: d.in, out: d.out })}
    ${at('home', `<p class="note">${d.tap}</p><button type="button" class="app" data-go="breathe" aria-label="${esc(d.open)}"><span><svg viewBox="0 0 60 60" aria-hidden="true"><path d="M18 24a12 12 0 0 1 21-6m3-8v9h-9M42 36a12 12 0 0 1-21 6m-3 8v-9h9" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg><em>99+</em></span>${d.app}</button>`)}
    ${at('breathe', `<h3>${d.breathe}</h3><p class="pill">${d.left}</p><div class="halo swell">${pose('breathe', 170)}</div><p class="count"><b class="left">8</b> <span class="how">${d.in}</span></p><div class="blocks" aria-hidden="true">${'<i></i>'.repeat(8)}</div>`)}
    ${at('choose', `<h3>${d.ask}</h3><div class="halo">${pose('guard', 200)}</div>${go('won', 'lime', d.no)}${go('open', 'plain', d.yes)}`)}
    ${at('won', `<div class="halo">${pose('joy', 200)}</div><h3>${d.wonH}</h3><p>${d.wonP}</p><p class="pill gold">${d.shells} ${thing('shell', 30)} <span class="sr">${d.shellsWord}</span></p>${go('home', 'plain', d.again)}`)}
    ${at('open', `<div class="halo">${pose('meh', 180)}</div><h3>${d.openH}</h3><p>${d.openP}</p><p class="note">${d.noApp}</p>${go('home', 'plain', d.again)}`)}
  </div></div></div>
</section>
<section class="deal">
  <div class="in"><h2>${t.deal.h}</h2><p>${t.deal.p}</p>
  <div class="talk"><div class="say">${json({ say: t.deal.say, sayOne: t.deal.sayOne, apps: t.deal.apps, total: t.deal.total, turn: t.deal.turn })}<p>${t.deal.say.replace(/\{(\w+)\}/g, (_, k) => t.deal[k][0])}</p></div><div class="says" aria-hidden="true">${pose('hello', 220)}</div></div>
  <div class="pair"><p>${t.deal.more}</p><p>${t.deal.tip}</p></div></div>
  ${wave('#FFD79B')}
</section>
<section class="race">
  <div class="in two"><div class="show">${screen(t.lang, 'race', t.race.alt)}<div class="nap" aria-hidden="true">${pose('hareSleep', 150)}</div></div>
  <div><h2>${t.race.h}</h2><p>${t.race.p}</p>
  <ul class="facts">${t.race.facts.map(([icon, h, p]) => `<li>${thing(icon, 56)}<div><h3>${h}</h3><p>${p}</p></div></li>`).join('')}</ul></div></div>
  <div class="in"><h3 class="mid">${t.race.ranks}</h3><ul class="ranks">${RANKS.map(([name, skin]) => `<li>${pose('hidden', 96, { skin })}<span>${t.lang === 'nl' ? NL[name].replace('mzwem', 'm&shy;zwem') : name}</span></li>`).join('')}</ul><p class="small">${t.race.note}</p></div>
  ${wave('#F6B183')}
</section>
${holes(t)}
<section class="mode dark">
  <div class="in two"><div><h2>${t.mode.h}</h2><p>${t.mode.p}</p><p>${t.mode.p2}</p></div><div class="show">${screen(t.lang, 'turtle', t.mode.alt, true)}</div></div>
</section>
<section class="night dark"><div class="stars" aria-hidden="true">${stars}</div><div class="moon" aria-hidden="true"><i></i><i></i><i></i></div>
  <div class="in"><h2><span>${t.night.time}</span> ${t.night.no}</h2><p>${t.night.p}</p><div class="duo" aria-hidden="true">${slab(800)}${pose('mehNight', 700)}</div></div>
  ${wave('#0E4260')}
</section>
<section class="priv dark">
  <div class="in two"><div class="shell" aria-hidden="true">${pose('hidden', 380)}</div><div><h2>${t.priv.h}</h2><p>${t.priv.p}</p><ul class="no">${t.priv.list.map((x) => `<li>${x}</li>`).join('')}</ul></div></div>
  <div class="in"><h3>${t.priv.whyH}</h3><dl>${t.priv.why.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl><p><a href="${to(t.lang, 'privacy')}">${t.priv.link}</a></p></div>
</section>
<section class="money dark"><div class="in"><h2>${m.h}</h2><div class="cards">${card(m.free, 'free')}${card(m.paid, 'paid')}</div><p class="small">${m.note}</p></div></section>
<section class="faq dark"><div class="in"><h2>${t.faq.h}</h2>${t.faq.list.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div></section>
<section class="end dark"><div class="in"><div aria-hidden="true">${pose('sleep', 220)}</div><h2>${t.end.h}</h2><p>${t.end.p}</p></div></section>`;
}
const track = `<div class="track" aria-hidden="true"><div class="hare"><span class="runs">${pose('hareRun', 34)}</span><span class="naps">${pose('hareSleep', 24)}</span></div><div class="nitro">${pose('run', 40)}</div>${thing('flag', 44)}</div>`;

function legal(t, page) {
  const text = LEGAL[page], l = t.lang;
  const date = new Intl.DateTimeFormat(l === 'nl' ? 'nl-NL' : 'en-US', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${LEGAL.updated}T12:00:00Z`));
  return `<div class="paper"><h1>${esc(text.title[l])}</h1><p class="lead">${esc(text.intro[l])}</p>${text.sections.map((s) => `<h2>${esc(s.h[l])}</h2>${s.list ? `<ul>${s.list[l].map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${s.p ? `<p>${esc(s.p[l])}</p>` : ''}`).join('')}<p class="small">${t.foot.updated.replace('{date}', date)}</p></div>`;
}
function key(t) {
  const k = t.key;
  return `<div class="paper key"${PREVIEW ? ' data-example="1"' : ''}>${json({ kept: k.kept, gone: k.gone, message: k.message, copied: k.copied })}
  <div class="whole" hidden><div class="holds" aria-hidden="true">${pose('guard', 190)}</div><h1>${k.h}</h1><p class="lead">${k.p}</p>${PREVIEW ? `<p class="small">${k.example}</p>` : ''}
    <div class="step"><h2>${k.k1}</h2><p>${k.k1p}</p><p class="digits" role="img"></p><button type="button" class="plain copyKey">${k.copyKey}</button></div>
    <div class="step"><h2>${k.k2}</h2><p>${k.k2p}</p><p class="code"></p><button type="button" class="lime send">${k.send}</button><button type="button" class="plain copyCode">${k.copyCode}</button></div>
    <h2>${k.k3}</h2><p>${k.k3p}</p><p class="small keep"></p></div>
  <div class="none"><div class="holds" aria-hidden="true">${pose('meh', 190)}</div><h1>${k.noneH}</h1><p class="lead">${k.noneP}</p><noscript><p>${k.noJs}</p></noscript></div></div>`;
}
const lost = (t) => `<div class="paper"><div class="holds">${pose('meh', 220)}</div><h1>${t.lost.h}</h1><p class="lead">${t.lost.p}</p></div>`;
const body = (t, page) => `${head(t, page)}<main id="${t.lang}-text">${page === 'home' ? home(t) : page === 'key' ? key(t) : page === 'lost' ? lost(t) : legal(t, page)}</main>${foot(t, page)}${page === 'home' ? track : ''}`;
const titleOf = (t, page) => page === 'home' ? t.title : `${page === 'key' ? t.key.title : page === 'lost' ? t.lost.title : LEGAL[page].title[t.lang]} · Protecturtle`;

const FONTS = [['Baloo 2', 800, 'Baloo2_800ExtraBold'], ['Nunito', 600, 'Nunito_600SemiBold'], ['Nunito', 800, 'Nunito_800ExtraBold']];
const css = FONTS.map(([f, w, file]) => `@font-face{font-family:'${f}';font-weight:${w};font-display:swap;src:url(${PREVIEW ? uri(`fonts/${file}.woff2`, 'font/woff2') : `/fonts/${file}.woff2`}) format('woff2')}`).join('\n')
  + `\n:root{${Object.entries(C).map(([n, v]) => `--${n}:${v}`).join(';')}}\n` + read('style.css');
if (!PREVIEW) fs.rmSync(OUT, { recursive: true, force: true }); // only what goes online is in there
fs.mkdirSync(OUT, { recursive: true });
const put = (f, text) => { fs.mkdirSync(path.dirname(path.join(OUT, f)), { recursive: true }); fs.writeFileSync(path.join(OUT, f), text); };

if (PREVIEW) {
  const pages = ['nl', 'en'].flatMap((l) => PAGES.map((p) => `<div class="page" id="${l}-${p}" lang="${l}" data-title="${esc(titleOf(WORDS[l], p))}"${l === 'nl' && p === 'home' ? '' : ' hidden'}>${body(WORDS[l], p)}</div>`)).join('\n');
  const router = `{const show=()=>{const at=document.getElementById(location.hash.slice(1)),page=at&&at.classList.contains('page')?at:document.querySelector('.page');for(const p of document.querySelectorAll('.page'))p.hidden=p!==page;document.documentElement.lang=page.lang;scrollTo(0,0)};addEventListener('hashchange',show);show()}`;
  put('preview.html', `<!DOCTYPE html><html lang="nl"><head><meta charset="utf-8"><title>Protecturtle website</title><meta name="claude:search" content="Preview of the Protecturtle website in Dutch and English: a playful landing page for an Android app blocker with a turtle, running from morning beach to deep sea, with a shield to try, privacy, terms and a key page."><meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}</style></head><body>${pages}<script>${router}</script><script>${read('key-code.js')}</script><script>${read('key.js')}</script><script>${read('site.js')}</script></body></html>`);
} else {
  const doc = (t, page) => {
    const base = WEBSITE, seen = PAGES.includes(page), quiet = page === 'key' || page === 'lost';
    const links = seen && !quiet && base ? `<link rel="canonical" href="${base}${to(t.lang, page)}">${['en', 'nl'].map((l) => `<link rel="alternate" hreflang="${l}" href="${base}${to(l, page)}">`).join('')}<meta property="og:image" content="${base}/pictures/${t.lang}/share.png">` : '';
    return `<!DOCTYPE html>\n<html lang="${t.lang}"><head><meta charset="utf-8"><title>${esc(titleOf(t, page))}</title><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="${esc(t.about)}"><meta property="og:title" content="${esc(titleOf(t, page))}"><meta property="og:description" content="${esc(t.about)}">${links}${quiet ? '<meta name="robots" content="noindex">' : ''}<meta name="theme-color" content="${page === 'home' ? '#BFF3E6' : C.cream}"><link rel="icon" href="/icon.png"><link rel="preload" href="/fonts/Baloo2_800ExtraBold.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/style.css"></head><body><a class="jump" href="#${t.lang}-text">${t.skip}</a>${body(t, page)}${page === 'key' ? '<script src="/key-code.js"></script><script src="/key.js"></script>' : page === 'home' ? '<script src="/site.js"></script>' : ''}</body></html>\n`;
  };
  for (const l of ['en', 'nl']) for (const p of [...PAGES, 'lost']) put(`${l === 'nl' ? 'nl/' : ''}${p === 'home' ? 'index' : p === 'lost' ? '404' : p}.html`, doc(WORDS[l], p));
  put('style.css', css);
  for (const f of ['site.js', 'key.js', 'key-code.js']) put(f, read(f));
  for (const d of ['fonts', 'pictures']) fs.cpSync(path.join(__dirname, d), path.join(OUT, d), { recursive: true });
  for (const l of ['en', 'nl']) fs.copyFileSync(path.join(ROOT, `store/pictures/${l}/banner.png`), path.join(OUT, `pictures/${l}/share.png`));
  fs.copyFileSync(path.join(ROOT, 'store/pictures/icon.png'), path.join(OUT, 'icon.png'));
  put('robots.txt', `User-agent: *\nAllow: /\n${WEBSITE ? `Sitemap: ${WEBSITE}/sitemap.xml\n` : ''}`);
  if (WEBSITE) put('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['en', 'nl'].flatMap((l) => ['home', 'privacy', 'terms'].map((p) => `<url><loc>${WEBSITE}${to(l, p)}</loc></url>`)).join('')}</urlset>`);
  // Cloudflare Pages reads this file: nothing from elsewhere may load, and nobody learns which link you came from.
  put('_headers', `/*\n  Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'\n  Referrer-Policy: no-referrer\n  X-Content-Type-Options: nosniff\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n`);
}
console.log('klaar', OUT);
