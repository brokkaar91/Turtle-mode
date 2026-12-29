/** The page /key: makes the key on this phone, and shows what to do with it. Nothing is sent anywhere. */
{
  const { saltOf, newKey, lockCode } = self.KeyCode;
  for (const root of document.querySelectorAll('.key')) {
    const $ = (s) => root.querySelector(s), words = JSON.parse($('.words').textContent);
    const show = async () => {
      const example = root.dataset.example === '1', salt = example ? 'an-example-salt-000000' : saltOf(location.hash);
      $('.none').hidden = !!salt; $('.whole').hidden = !salt;
      if (!salt) return;
      let key = null, kept = false;
      // The same link shows the same key again: a new one would not fit the lock code that was sent back.
      try { key = example ? '204816' : localStorage.getItem(`key:${salt}`); } catch { /* no storage here */ }
      if (!key || !/^\d{6}$/.test(key)) key = newKey((box) => crypto.getRandomValues(box));
      try { if (!example) localStorage.setItem(`key:${salt}`, key); kept = example || localStorage.getItem(`key:${salt}`) === key; } catch { /* then it has to be written down */ }
      const code = await lockCode(salt, key, (bytes) => crypto.subtle.digest('SHA-256', bytes));
      $('.digits').textContent = `${key.slice(0, 3)} ${key.slice(3)}`; $('.digits').setAttribute('aria-label', [...key].join(' '));
      $('.code').textContent = code;
      $('.keep').textContent = kept ? words.kept : words.gone; $('.keep').classList.toggle('warn', !kept);
      const message = words.message.replace('{code}', code);
      const copy = (button, text) => { button.onclick = async () => { const was = button.dataset.was || (button.dataset.was = button.textContent); try { await navigator.clipboard.writeText(text); button.textContent = words.copied; setTimeout(() => (button.textContent = was), 1800); } catch { getSelection().selectAllChildren(button === $('.copyKey') ? $('.digits') : $('.code')); } }; };
      copy($('.copyKey'), key); copy($('.copyCode'), code);
      $('.send').hidden = !navigator.share || example; $('.send').onclick = () => navigator.share({ text: message }).catch(() => {});
    };
    void show(); addEventListener('hashchange', show);
  }
}
