/**
 * The friend's key (src/lib/siteGuard.ts explains the whole idea). This page makes a key of 6 digits, shows it only to the friend, and gives a
 * lock code to send back: the first 40 bits of SHA-256("salt:key") in Crockford base32. A test keeps this the same as the app (siteKeyPage.test.ts).
 */
(function (root) {
  const LETTERS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  /** The salt in "#s=…", or null when the link is not whole. */
  const saltOf = (hash) => (/^#s=([A-Za-z0-9_-]{22})$/.exec(hash) || [])[1] || null;
  /** Six digits, every one as likely: numbers that would favor the low ones are thrown away. */
  function newKey(fill) {
    const box = new Uint32Array(1), top = Math.floor(2 ** 32 / 1e6) * 1e6;
    do fill(box); while (box[0] >= top);
    return String(box[0] % 1e6).padStart(6, '0');
  }
  /** `digest`: SHA-256 of bytes, as a promise. */
  async function lockCode(salt, key, digest) {
    const hash = new Uint8Array(await digest(new TextEncoder().encode(`${salt}:${key}`)));
    let bits = 0, out = '';
    for (let i = 0; i < 5; i++) bits = bits * 256 + hash[i];
    for (let i = 7; i >= 0; i--) out += LETTERS[Math.floor(bits / 2 ** (i * 5)) % 32];
    return `${out.slice(0, 4)}-${out.slice(4)}`;
  }
  const all = { saltOf, newKey, lockCode };
  if (typeof module !== 'undefined' && module.exports) module.exports = all;
  else root.KeyCode = all;
})(typeof self !== 'undefined' ? self : this);
