/**
 * The clips for TikTok and Reels (docs/MARKETING.md): 1080 × 1920, 30 pictures a second, no sound, in both languages. Drawn, never filmed.
 *   NODE_PATH=$(npm root -g) node marketing/clips.js <folder> [nitro,night,race] [nl,en]        → <folder>/nitro-nl.mp4 …
 *   STILLS=1 …                                                                                  → only a sheet of 12 moments per clip, quick
 * Every picture is drawn from the time alone, so the same clip always comes out the same. Words stay between 200 and 1450 from the top and
 * 120 from the right: the rest is under the buttons of the app.
 */
const { chromium } = require('playwright'), { spawn, execFileSync } = require('child_process'), fs = require('fs'), path = require('path');
const { pose, thing, fonts, slab, cloud, COLORS: C, INK } = require('./kit.js');
const [, , OUT = 'clips', only = 'nitro,night,race', langs = 'nl,en'] = process.argv, W = 1080, H = 1920, FPS = 30;

const WORDS = {
  nl: { soon: 'Binnenkort voor Android', wins: 'Traag<br>wint.', nitro: ['Dit is Nitro.', 'Nitro is niet snel.', 'Hij was er toch eerder dan jij.'], night: ['POV:<br>het is 02:14', 'nog één filmpje', 'Nee.'], days: ['Maandag', 'Dinsdag', 'Woensdag', 'Donderdag', 'Vrijdag', 'Zaterdag', 'Zondag'], versus: 'Haas tegen schildpad' },
  en: { soon: 'Coming soon to Android', wins: 'Slow<br>wins.', nitro: ['This is Nitro.', 'Nitro is not fast.', 'He still got here first.'], night: ['POV:<br>it’s 2:14 AM', 'just one more video', 'No.'], days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], versus: 'Hare vs. turtle' },
};
const box = (id, inner, style = '') => `<div id="${id}" class="b" style="${style}">${inner}</div>`;
const say = (id, text, size, color, top = 230) => box(id, text, `left:70px;width:940px;top:${top}px;text-align:center;font:800 ${size}px/1.02 'Baloo 2';letter-spacing:-.015em;color:${color};text-wrap:balance`);
const wave = (y, color, len = 480, a = 26) => { let d = `M-600 ${y}`; for (let x = -600; x < W + 600; x += len) d += `q${len / 4} ${-a} ${len / 2} 0t${len / 2} 0`; return `<path d="${d}V${H}H-600Z" fill="${color}"/>`; };
const beach = `<svg class="b" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="overflow:visible"><g id="sea2">${wave(1130, '#A5E3EA')}</g><g id="sea1">${wave(1180, '#7ED7E8')}</g>
  <path d="M-200 1390C200 1330 700 1400 1300 1350V1920H-200Z" fill="${C.sand}"/><path d="M-200 1700C300 1640 800 1730 1300 1670V1920H-200Z" fill="#F5D79A"/></svg>`;
const NIGHT = '#061425';
/** The finish: a checkered strip over both lanes. */
const finish = Array.from({ length: 24 }, (_, i) => `<rect x="${802 + (i % 2) * 24}" y="${1246 + Math.floor(i / 2) * 28}" width="24" height="28" fill="${Math.floor(i / 2) % 2 === i % 2 ? INK : '#fff'}"/>`).join('');
/** The last two seconds, the same for every clip: he, the slogan, the name. */
const end = (w, dark) => box('end', `
  ${box('endWave', `<svg width="${W}" height="${H + 160}" viewBox="0 0 ${W} ${H + 160}" style="display:block"><path d="M0 80Q135 0 270 80T540 80T810 80T1080 80V${H + 160}H0Z" fill="${dark ? '#0E4260' : '#BFF3E6'}"/></svg>`, 'top:0;left:0')}
  ${say('endSay', w.wins, 236, dark ? '#fff' : INK, 230)}
  ${box('endHim', `<div style="position:relative;width:640px;height:700px"><div class="b" style="bottom:0;left:0">${slab(640)}</div><div class="b" style="left:0;bottom:78px;width:640px;display:flex;justify-content:center">${pose(dark ? 'mehNight' : 'meh', dark ? 640 : 590)}</div></div>`, 'left:220px;top:730px')}
  ${box('endName', `<div style="display:flex;align-items:center;justify-content:center;gap:18px;font:800 92px/1 'Baloo 2';color:${dark ? '#fff' : INK}">${pose('peek', 120)}<span style="padding-top:16px">Protec<span style="color:${dark ? '#48E3C2' : C.teal}">turtle</span></span></div><div style="font:800 44px/1.2 Nunito;color:${dark ? '#C5DBEF' : '#2F4660'};text-align:center;margin-top:6px">${w.soon}</div>`, 'left:0;width:1080px;top:1475px')}`, `inset:0;width:${W}px;height:${H}px`);

const CLIPS = {
  // He comes in, sitting. The hare has been past three times by then.
  nitro: { seconds: 11.5, dark: false, html: (w) => `<div class="b" style="inset:0;background:linear-gradient(#BFF3E6,#DDF7EE 45%,#FFF1CF 62%)"></div>${box('c1', cloud(430, '#fff'), 'top:640px')}${box('c2', cloud(330, '#fff'), 'top:820px')}
    <div id="cam" class="b" style="inset:0;width:1080px;height:1920px;transform-origin:540px 1250px">${beach}${box('hare', pose('hareRun', 340), 'top:1010px;left:0')}${box('dust', `<svg width="420" height="120" viewBox="0 0 420 120"><g fill="${C.sandDeep}"><circle cx="60" cy="80" r="26"/><circle cx="130" cy="60" r="36"/><circle cx="210" cy="82" r="24"/><circle cx="290" cy="70" r="16"/><circle cx="350" cy="86" r="10"/></g></svg>`, 'top:1270px;left:0')}
    ${box('him', `<div class="b" style="left:0;top:560px">${slab(700)}</div><div class="b" style="left:0;top:0;width:700px;display:flex;justify-content:center">${pose('meh', 640)}</div>${box('ping', `<div style="font:800 62px/1 'Baloo 2';color:#fff;background:#C23A40;border:8px solid ${INK};border-radius:60px;padding:12px 30px 4px">99+</div>`, 'left:410px;top:-52px')}`, 'top:880px;left:0')}</div>
    ${say('s0', w.nitro[0], 168, INK)}${say('s1', w.nitro[1], 168, INK)}${say('s2', w.nitro[2], 142, INK)}`,
    draw: (t, $, k) => {
      $('c1').x(-140 + t * 9); $('c2').x(720 - t * 7); $('sea1').x(Math.sin(t * 1.1) * 34); $('sea2').x(Math.cos(t * 0.9) * 40);
      // A push, a rest, a push, a rest. Each one gets him a little closer.
      const push = 0.95, n = Math.floor(t / push), at = Math.min(1, (n + k.ease(k.part(t, n * push, n * push + 0.6))) / 8.2), shift = k.part(t % push, 0, 0.6);
      $('him').set(`translate(${-560 + at * 750}px,0) rotate(${(Math.sin(shift * Math.PI) * -2.2).toFixed(2)}deg)`);
      const run = [[1.05, 1], [3.55, -1], [5.75, 1]].find(([a]) => t >= a && t < a + 0.75);
      $('hare').show(!!run); $('dust').show(!!run);
      if (run) { const p = k.part(t, run[0], run[0] + 0.75), x = run[1] > 0 ? -400 + p * 1900 : 1480 - p * 1900, hop = Math.abs(Math.sin(p * 13)) * -46; $('hare').set(`translate(${x}px,${hop}px) scaleX(${run[1]})`); $('dust').set(`translate(${x - run[1] * 360}px,0) scaleX(${-run[1]})`); }
      $('s0').word(t, 0, 2.6, true); $('s1').word(t, 2.75, 5.7); $('s2').word(t, 6.3, 9.2);
      const fall = k.part(t, 7.15, 7.5); $('ping').show(t > 7.15); $('ping').set(`translateY(${-900 * (1 - fall * fall)}px) rotate(${-9 + Math.sin(k.part(t, 7.5, 8) * 9) * 5 * (1 - k.part(t, 7.5, 8))}deg)`);
      $('cam').set(`scale(${1 + 0.1 * k.ease(k.part(t, 7.7, 9))})`);
    } },
  // A dark room. The screen goes on, and he is already sitting on it.
  night: { seconds: 10.5, dark: true, html: (w) => `<div class="b" style="inset:0;background:${NIGHT}"></div>${box('window', `<svg width="420" height="520" viewBox="0 0 420 520"><rect x="10" y="10" width="400" height="500" rx="26" fill="#10314C" stroke="#1C4562" stroke-width="16"/><circle cx="290" cy="150" r="54" fill="#FFE9A6"/><g fill="#fff"><circle cx="90" cy="110" r="5"/><circle cx="150" cy="210" r="4"/><circle cx="330" cy="330" r="5"/><circle cx="80" cy="380" r="4"/><circle cx="260" cy="430" r="4"/></g><path d="M210 10V510M10 260H410" stroke="#1C4562" stroke-width="14"/></svg>`, 'left:610px;top:670px;opacity:.75')}
    <div class="b" style="left:0;top:1560px;width:1080px;height:360px;background:#0E2740;border-top:14px solid #1C4562"></div>
    <div id="cam" class="b" style="inset:0;width:1080px;height:1920px;transform-origin:540px 1180px">${box('glow', '', `left:-160px;top:560px;width:1400px;height:1400px;background:radial-gradient(closest-side,rgba(127,214,255,.62),rgba(164,123,239,.26) 45%,transparent)`)}
    ${box('off', `<div style="filter:saturate(.35) brightness(.2)">${slab(840)}</div>`, 'left:120px;top:1470px')}${box('on', slab(840), 'left:120px;top:1470px')}
    ${box('dim', pose('mehNight', 790), 'left:120px;width:840px;top:755px;display:flex;justify-content:center;filter:brightness(.2)')}${box('him', pose('mehNight', 790), 'left:120px;width:840px;top:755px;display:flex;justify-content:center')}</div>
    ${say('s0', w.night[0], 146, '#fff')}${box('s1', `<div style="display:inline-block;background:#fff;color:${INK};border:9px solid ${INK};border-radius:60px 60px 60px 14px;padding:30px 54px 20px;font:800 84px/1.1 'Baloo 2'"><span id="typed"></span><span id="caret" style="color:#30BEA4">|</span></div>`, 'left:70px;top:300px;white-space:nowrap')}${say('s2', w.night[2], 420, '#fff', 210)}`,
    draw: (t, $, k, w) => {
      const on = t > 1.5 && t < 8.25 ? (t < 1.58 || (t > 1.66 && t < 1.72) ? 0.5 : 1) : 0;
      $('glow').see(on * (0.9 + 0.1 * Math.sin(t * 5))); $('on').see(on); $('him').see(on); $('dim').see(t < 1.5 ? 0 : 1);
      $('s0').word(t, 0, 3, true); $('s1').word(t, 3.15, 6.05);
      const n = Math.floor(k.part(t, 3.4, 4.7) * w.night[1].length); $('typed').text(w.night[1].slice(0, n)); $('caret').see(Math.floor(t * 2.4) % 2 ? 1 : 0);
      const hit = k.part(t, 6.35, 6.5); $('s2').show(t > 6.35 && t < 8.6); $('s2').set(`scale(${1.9 - 0.9 * hit})`); $('s2').see(hit);
      const shake = t > 6.5 && t < 6.85 ? (6.85 - t) * 50 : 0, near = 1 + 0.13 * k.ease(k.part(t, 4.6, 6.3));
      $('cam').set(`translate(${(Math.sin(t * 90) * shake).toFixed(1)}px,${(Math.cos(t * 77) * shake).toFixed(1)}px) scale(${near.toFixed(4)})`);
    } },
  // A week in nine seconds.
  race: { seconds: 13, dark: false, html: (w) => `<div id="sky" class="b" style="inset:0"></div>${box('sun', `<svg width="220" height="220"><circle cx="110" cy="110" r="100" fill="#FFE07A"/></svg>`, 'left:0;top:0')}<div class="b" style="left:0;right:0;top:1500px;bottom:0;background:#F5D79A"></div>${box('shore', beach, 'left:0;top:-210px')}<div id="dusk" class="b" style="inset:0;background:#16395C"></div>
    <svg class="b" width="${W}" height="${H}"><path d="M50 1246H820M50 1580H820" stroke="#fff" stroke-opacity=".7" stroke-width="12" stroke-linecap="round" stroke-dasharray="46 40"/>${finish}</svg>
    ${box('flag', thing('flag', 330), 'left:742px;top:912px')}
    ${box('hareRun', pose('hareRun', 300), 'left:0;top:940px')}${box('hareSit', `<div style="position:relative">${pose('hareRun', 300)}<div class="b" style="left:150px;top:118px;transform:rotate(-14deg)">${thing('phone', 120)}</div></div>`, 'left:0;top:940px')}${box('hareSleep', pose('hareSleep', 210), 'left:0;top:1036px')}${box('hareOops', pose('hareOops', 300), 'left:0;top:940px')}
    ${box('nitro', pose('run', 340), 'left:0;top:1244px')}${box('joy', pose('joy', 400), 'left:0;top:1190px')}
    ${box('likes', [0, 1, 2, 3].map((i) => `<div id="like${i}" class="b">${thing('heart', 90)}</div>`).join(''), 'left:0;top:880px')}
    ${say('versus', w.versus, 84, INK, 470)}${w.days.map((d, i) => say(`day${i}`, d, 178, INK, 256)).join('')}`,
    draw: (t, $, k, w) => {
      const D = 1.25, day = Math.min(6, Math.floor(t / D)), inDay = Math.min(1, (t - day * D) / D), week = Math.min(7, t / D);
      w.days.forEach((_, i) => { $(`day${i}`).show(i === day && t < 10.8); if (i === day) $(`day${i}`).set(`scale(${i || inDay > 0.2 ? 1 + 0.12 * (1 - k.ease(k.part(inDay, 0, 0.16))) * (i ? 1 : 0) : 1})`); });
      $('versus').word(t, 0, 2.3, true);
      // Every day the sun comes up and goes down.
      const up = Math.sin(inDay * Math.PI), late = t > 7 * D; $('sun').set(`translate(${late ? 700 : -60 + inDay * 960}px,${920 - (late ? 0.55 : up) * 330}px)`); $('dusk').see(late ? 0 : 0.4 * (1 - k.part(up, 0, 0.55)));
      $('sky').color('background', 'linear-gradient(#BFF3E6,#DDF7EE 45%,#FFF1CF 62%)'); $('sea1').x(Math.sin(t * 1.3) * 34); $('sea2').x(Math.cos(t) * 40);
      // The hare: gone on Monday, on his phone on Tuesday, asleep from Wednesday, awake when it is over.
      const hx = 20 + 420 * k.ease(k.part(t, 0.25, 1.15)), wake = 7 * D - 0.35, state = t < 1.2 ? 'hareRun' : t < 2 * D + 0.35 ? 'hareSit' : t < wake ? 'hareSleep' : 'hareOops';
      for (const s of ['hareRun', 'hareSit', 'hareSleep', 'hareOops']) $(s).show(s === state);
      $(state).set(`translate(${hx}px,${state === 'hareRun' ? -Math.abs(Math.sin(t * 16)) * 42 : state === 'hareOops' ? -90 * Math.sin(k.part(t, wake, wake + 0.35) * Math.PI) : 0}px)${state === 'hareSleep' ? ` scale(1,${(1 + 0.03 * Math.sin(t * 3)).toFixed(3)})` : ''}`);
      for (let i = 0; i < 4; i++) { const p = k.part(t, 1.35 + i * 0.32, 2.35 + i * 0.32); $(`like${i}`).see(p > 0 && p < 1 ? 1 - p : 0); $(`like${i}`).set(`translate(${hx + 200 + (i % 2 ? 50 : -20)}px,${40 - p * 260}px) scale(${0.7 + p * 0.5})`); }
      // Nitro: as fast on Sunday as on Monday.
      const nx = 0 + 640 * Math.min(1, week / 6.75), won = week >= 6.75;
      $('nitro').show(!won); $('joy').show(won); $('nitro').set(`translate(${nx}px,${(-Math.abs(Math.sin(t * 4.6)) * 12).toFixed(1)}px) rotate(${(Math.sin(t * 4.6) * 3.4).toFixed(2)}deg)`);
      $('joy').set(`translate(${nx - 30}px,${(-Math.abs(Math.sin((t - 8.4) * 5)) * 60 * (1 - k.part(t, 8.4, 10.4))).toFixed(1)}px)`);
    } },
};

/** Runs in the page: small helpers, and one picture for a moment. */
const inPage = `
const k={part:(t,a,b)=>Math.min(1,Math.max(0,(t-a)/(b-a))),ease:(x)=>1-(1-x)**3};
const of={},$=(id)=>of[id]??=(()=>{const e=document.getElementById(id);return{e,set:(v)=>{e.style.transform=v},x:(v)=>{e.style.transform='translateX('+v+'px)'},see:(v)=>{e.style.opacity=v},show:(v)=>{e.style.display=v?'':'none'},text:(v)=>{e.textContent=v},color:(n,v)=>{e.style[n]=v},
word(t,a,b,first){const on=t>=a&&t<b;this.show(on);if(!on)return;const p=first?1:k.ease(k.part(t,a,a+.28)),out=k.part(t,b-.18,b);e.style.opacity=Math.min(p,1-out);e.style.transform='translateY('+(1-p)*46+'px)'}}})();
const last=(t)=>{$('end').show(t>=0);if(t<0)return;const up=k.ease(k.part(t,0,.5));$('endWave').set('translateY('+(1-up)*2000+'px)');const s=k.ease(k.part(t,.3,.6));$('endSay').see(s);$('endSay').set('scale('+(.8+.2*s)+')');const h=k.ease(k.part(t,.15,.6));$('endHim').set('translateY('+(1-h)*1300+'px)');$('endName').see(k.part(t,.55,.8))};`;

async function make(b, name, lang) {
  const clip = CLIPS[name], w = WORDS[lang], p = await b.newPage({ viewport: { width: W, height: H } });
  p.on('pageerror', (e) => { console.error(name, lang, e.message); process.exitCode = 1; });
  await p.setContent(`<!doctype html><meta charset="utf8"><style>${fonts()}*{box-sizing:border-box}body{margin:0;width:${W}px;height:${H}px;overflow:hidden;position:relative}.b{position:absolute}</style>${clip.html(w)}${end(w, clip.dark)}<script>${inPage}const draw=${clip.draw};window.at=(t)=>{draw(t,$,k,${JSON.stringify(w)});last(t-${clip.seconds - 2.5})}</script>`);
  await p.evaluate(() => document.fonts.ready);
  const shot = async (t) => { await p.evaluate((x) => window.at(x), t); return p.screenshot({ type: 'jpeg', quality: 94 }); };
  const file = path.join(OUT, `${name}-${lang}`);
  if (process.env.STILLS) {
    const dir = `${file}-stills`; fs.mkdirSync(dir, { recursive: true });
    for (let i = 0; i < 12; i++) fs.writeFileSync(path.join(dir, `${String(i).padStart(2, '0')}.jpg`), await shot(((i + 0.5) / 12) * clip.seconds));
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', path.join(dir, '%02d.jpg'), '-vf', 'scale=320:-1,tile=6x2:padding=8', '-frames:v', '1', `${file}.png`]); fs.rmSync(dir, { recursive: true });
  } else {
    // A silent track goes along: some apps refuse a clip without one.
    const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', String(FPS), '-i', '-', '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo', '-shortest', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', `${file}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
    const done = new Promise((r, x) => ff.on('close', (c) => (c ? x(new Error(`ffmpeg ${c}`)) : r())));
    for (let i = 0; i < clip.seconds * FPS; i++) if (!ff.stdin.write(await shot(i / FPS))) await new Promise((r) => ff.stdin.once('drain', r));
    ff.stdin.end(); await done;
  }
  await p.close(); console.log('klaar', file);
}
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch(), jobs = only.split(',').flatMap((n) => langs.split(',').map((l) => [n, l]));
  await Promise.all([0, 1, 2].map(async () => { for (let j = jobs.shift(); j; j = jobs.shift()) await make(b, ...j); }));
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
