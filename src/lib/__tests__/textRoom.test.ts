import { readFileSync, readdirSync, statSync } from 'fs';
import { join } from 'path';

/**
 * Android cuts letters off at the edge of their line; a browser lets them stick
 * out. "Emergency open" lost the tails of its g, y and p that way (seen on a real
 * Android 14, 2026-12-27), because the size was changed and the line was not.
 */
const SRC = join(__dirname, '..', '..');
/** Below this the tails of g, p and y are cut: Nunito needs more room than our display font. */
const ROOM = { display: 1.06, text: 1.14 };

const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === '__tests__' ? [] : files(path);
    return path.endsWith('.tsx') ? [path] : [];
  });

const typography = readFileSync(join(SRC, 'theme', 'typography.ts'), 'utf8');
const base = Object.fromEntries(
  [...typography.matchAll(/(\w+): \{([^}]*fontSize[^}]*)\}/g)].map(([, name, body]) => [
    name!,
    { size: Number(/fontSize: ([\d.]+)/.exec(body!)![1]), line: Number(/lineHeight: ([\d.]+)/.exec(body!)?.[1] ?? NaN), display: /font\('display'/.test(body!) },
  ]),
);

it('knows the text styles', () => {
  expect(base.heading).toEqual({ size: 18, line: 23, display: false });
  expect(base.title!.display).toBe(true);
});

it('gives every text a line that is high enough for its letters', () => {
  const tight: string[] = [];
  for (const file of files(SRC)) {
    const source = readFileSync(file, 'utf8');
    // `styles.caption` counts as if it was written on the spot: "Goed gedaan" lost its g that way.
    const named = Object.fromEntries([...source.matchAll(/^ {2}(\w+): \{([^{}]*)\}/gm)].map(([, name, body]) => [name!, body!]));
    for (const m of source.matchAll(/\bt\.(\w+),((?:[^[\]]|\[[^\]]*\])*)\]/g)) {
      const style = base[m[1]!];
      if (!style) continue;
      const all = m[2]!.replace(/styles\.(\w+)/g, (_, name: string) => named[name] ?? '');
      const size = /fontSize: ([\d.]+)\b/.exec(all)?.[1];
      if (!size) continue;
      const line = /lineHeight: ([^,}]+)/.exec(all)?.[1];
      // A line that is worked out ("size + 6") is left alone.
      const high = line === undefined ? style.line : Number(line);
      if (Number.isNaN(high)) continue;
      const room = high / Number(size);
      if (room < (style.display ? ROOM.display : ROOM.text)) tight.push(`${file.slice(SRC.length + 1)}: t.${m[1]} ${size}/${high}`);
    }
  }
  expect(tight).toEqual([]);
});

/**
 * Every weight is a letter file of its own. Asked for a weight next to one of them,
 * Android finds no such file and quietly draws the words in its own letters.
 */
it('never asks for a weight next to our own letters', () => {
  // The drawing of Android's own settings screen is meant to look like Android.
  const own = files(SRC).filter((f) => !f.endsWith('SettingsPhone.tsx') && /fontWeight/.test(readFileSync(f, 'utf8')));
  expect(own.map((f) => f.slice(SRC.length + 1))).toEqual([]);
});

/**
 * The app draws from edge to edge, so Android makes no room for its keyboard by itself: in the sheet
 * where someone types what they do instead, their words stood behind it. And unless the page says so,
 * the first tap on a button next to the field only puts the keyboard away.
 */
it('keeps what someone types above the keyboard, and the button next to it works at once', () => {
  const all = files(SRC).map((path) => ({ name: path.slice(SRC.length + 1), code: readFileSync(path, 'utf8') }));
  const makesRoom = (code: string) => /<(KeyboardRoom|SettingsScreen|OnboardingStep|BottomSheet)\b/.test(code);
  const usedBy = (name: string) => {
    const part = /(\w+)\.tsx$/.exec(name)![1]!;
    return all.filter((f) => new RegExp(`<${part}\\b`).test(f.code));
  };
  const fields = all.filter((f) => /<TextInput\b/.test(f.code));
  expect(fields.length).toBeGreaterThan(5);
  // A part with a field in it: then the screens that show it make the room.
  const behind = fields.filter((f) => !makesRoom(f.code)).flatMap((f) => (usedBy(f.name).length > 0 ? usedBy(f.name).filter((u) => !makesRoom(u.code)) : [f]));
  expect(behind.map((f) => f.name)).toEqual([]);
  const rooms = all.filter((f) => /<KeyboardRoom>/.test(f.code) && /<ScrollView\b/.test(f.code));
  expect(rooms.map((f) => f.name)).toEqual(expect.arrayContaining(['components/BottomSheet.tsx', 'components/OnboardingStep.tsx', 'components/SettingsScreen.tsx']));
  expect(rooms.filter((f) => !/keyboardShouldPersistTaps="handled"/.test(f.code)).map((f) => f.name)).toEqual([]);
});
