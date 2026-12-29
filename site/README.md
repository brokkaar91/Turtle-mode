# The website

Home, privacy, terms and `/key`, in English (`/`) and Dutch (`/nl`). Plain files, made by one script. **Not online yet:** that waits for the domain
(docs/TURTLE-STAPPEN.md).

```bash
node site/build.js                                          # → site/dist, to put on Cloudflare Pages
NODE_PATH=$(npm root -g) node site/check.js [pictures]      # walks through it: three widths, both languages, ±20 s
node site/build.js --preview                                # → site/dist/preview.html, everything in one file, to show Geoff
```

- `words.js`: every text. Privacy and terms come from `src/data/legal.json`, the same as in the app.
- `style.css`, `site.js` (the shield you can try, the sentence, the race along the bottom), `key.js` and `key-code.js` (the friend's key).
- `pictures/`: the race and turtle mode, from `marketing/screens.js`, 760 wide. `fonts/`: Baloo 2 and Nunito, only the letters we use (SIL OFL).
- Links to Google Play, the mail address and the real domain appear by themselves once `src/config/contact.ts` has them.
- No cookies, no counters, nothing from another server: `_headers` blocks it, and `check.js` fails on it. Keep Web Analytics off in Cloudflare.
