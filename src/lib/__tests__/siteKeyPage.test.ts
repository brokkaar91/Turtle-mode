import { createHash, randomFillSync } from 'crypto';

import { lockCode, newSalt, parseLockCode } from '../siteGuard';

// The page the friend opens is plain JavaScript (site/key-code.js): it has to agree with the app to the letter.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const page = require('../../../site/key-code.js') as {
  saltOf: (hash: string) => string | null;
  newKey: (fill: (box: Uint32Array) => void) => string;
  lockCode: (salt: string, key: string, digest: (b: Uint8Array) => Promise<ArrayBuffer | Uint8Array>) => Promise<string>;
};
const digest = async (b: Uint8Array) => new Uint8Array(createHash('sha256').update(b).digest());

describe('the page /key', () => {
  it('gives the same lock code as the app, for any link and key', async () => {
    for (let i = 0; i < 200; i++) {
      const salt = newSalt();
      const key = page.newKey((box) => randomFillSync(box));
      expect(key).toMatch(/^\d{6}$/);
      expect(page.saltOf(`#s=${salt}`)).toBe(salt);
      expect(parseLockCode(await page.lockCode(salt, key, digest))).toBe(lockCode(salt, key));
    }
  });

  it('makes no key from a link that is not whole', () => {
    for (const hash of ['', '#s=', '#s=short', '#x=AbCdEfGhIjKlMnOpQrSt_-', '#s=AbCdEfGhIjKlMnOpQrSt_-more']) expect(page.saltOf(hash)).toBeNull();
  });

  it('keeps the zeros in front, and draws again above the last whole million', () => {
    const draws = [4294967295, 42];
    expect(page.newKey((box) => void (box[0] = draws.shift()!))).toBe('000042');
  });
});
