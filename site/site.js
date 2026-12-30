/** What moves on the website: the shield you can try, the sentence, the rabbit holes, and the race along the bottom. No cookies, no counting, nothing sent. */
{
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  /* ---- try the shield: tap the app, breathe for eight seconds, choose */
  for (const demo of document.querySelectorAll('.demo')) {
    const words = JSON.parse(demo.querySelector('.words').textContent), $ = (s) => demo.querySelector(s);
    let timer = 0;
    const go = (step, focus = true) => {
      clearInterval(timer); demo.dataset.step = step;
      for (const s of demo.querySelectorAll('[data-at]')) s.hidden = s.dataset.at !== step;
      if (focus) $(`[data-at="${step}"]`).focus({ preventScroll: true });
      if (step !== 'breathe') return;
      let left = 8;
      const tick = () => {
        $('.left').textContent = left; $('.how').textContent = left > 4 ? words.in : words.out;
        demo.querySelectorAll('.blocks i').forEach((b, i) => b.classList.toggle('on', i < 8 - left));
      };
      tick(); timer = setInterval(() => { left -= 1; if (left > 0) tick(); else go('choose'); }, 1000);
    };
    demo.addEventListener('click', (e) => { const to = e.target.closest('[data-go]'); if (to) go(to.dataset.go); });
    go('home', false);
  }

  /* ---- the agreement: a word changes when you tap it */
  for (const deal of document.querySelectorAll('.say')) {
    const words = JSON.parse(deal.querySelector('.words').textContent), at = { apps: 0, total: 0, turn: 0 }, p = deal.querySelector('p');
    const write = (focus) => {
      p.textContent = '';
      for (const part of (at.apps === 2 ? words.sayOne : words.say).split(/(\{\w+\})/)) {
        const name = part.slice(1, -1);
        if (!(name in at)) { p.append(part); continue; }
        const b = document.createElement('button'); b.type = 'button'; b.className = name; b.textContent = words[name][at[name]];
        b.onclick = () => { at[name] = (at[name] + 1) % words[name].length; write(name); };
        p.append(b);
      }
      if (focus) p.querySelector(`.${focus}`).focus();
    };
    write();
  }

  /* ---- the rabbit holes: a tap, and Nitro sits on it */
  for (const beach of document.querySelectorAll('.holes')) {
    const said = JSON.parse(beach.querySelector('.words').textContent), holes = [...beach.querySelectorAll('.hole')];
    beach.addEventListener('click', (e) => {
      const hole = e.target.closest('.hole'); if (!hole) return;
      hole.setAttribute('aria-pressed', hole.getAttribute('aria-pressed') !== 'true');
      const n = holes.filter((h) => h.getAttribute('aria-pressed') === 'true').length;
      beach.querySelector('.said').textContent = said[n < 2 ? n : n < holes.length ? 2 : 3].replace('{n}', n);
    });
  }

  /* ---- the race: the hare sprints and falls asleep, Nitro walks as far as you have read */
  for (const track of document.querySelectorAll('.track')) {
    const hare = track.querySelector('.hare'), nitro = track.querySelector('.nitro');
    let asked = 0;
    const move = () => {
      asked = 0; if (!track.offsetParent && getComputedStyle(track).display === 'none') return;
      const all = document.documentElement.scrollHeight - innerHeight, p = all > 0 ? Math.min(1, Math.max(0, scrollY / all)) : 0;
      const h = p < 0.16 ? (p / 0.16) * 0.64 : p < 0.93 ? 0.64 : 0.64 + ((p - 0.93) / 0.07) * 0.2;
      const room = track.clientWidth - 92;
      hare.style.transform = `translateX(${(h * room).toFixed(1)}px)`; nitro.style.transform = `translateX(${(p * room).toFixed(1)}px)`;
      track.classList.toggle('asleep', p >= 0.16 && p < 0.93);
    };
    const ask = () => { if (!asked && !calm.matches) asked = requestAnimationFrame(move); };
    addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); addEventListener('hashchange', ask); ask();
  }
}
