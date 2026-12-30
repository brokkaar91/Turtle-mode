import { APP_HOLES, HOLES, KNOWN_SITES } from '@/data/sites';

import { appBehind, encodeSiteRules, matchSite, normalizeSite, siteKey, siteLogo, siteName, siteOfApp } from '../sites';
import { categoryOf } from '../siteCategories';

const TT = 'com.zhiliaoapp.musically';
const YT = 'com.google.android.youtube';

describe('normalizeSite', () => {
  it('turns what people type into a bare host', () => {
    expect(normalizeSite('https://www.Reddit.com/r/all?x=1')).toBe('reddit.com');
    expect(normalizeSite('  x.com ')).toBe('x.com');
    expect(normalizeSite('m.youtube.com:443/watch')).toBe('m.youtube.com');
  });

  it('refuses things that are not a website address', () => {
    expect(normalizeSite('')).toBeNull();
    expect(normalizeSite('reddit')).toBeNull();
    expect(normalizeSite('funny cats')).toBeNull();
    expect(normalizeSite('bad_host.com')).toBeNull();
    expect(normalizeSite('site.c')).toBeNull();
    expect(normalizeSite('..com')).toBeNull();
  });
});

describe('a closed site', () => {
  const closed = ['reddit.com', 'x.com', 'nu.nl'];

  it('covers everything under it', () => {
    expect(matchSite('reddit.com', closed)).toEqual({ site: 'reddit.com', at: 'reddit.com' });
    expect(matchSite('old.reddit.com', closed)).toEqual({ site: 'reddit.com', at: 'reddit.com' });
    expect(matchSite('www.X.com', closed)).toEqual({ site: 'x.com', at: 'x.com' });
    expect(matchSite('m.nu.nl', closed)).toEqual({ site: 'nu.nl', at: 'nu.nl' });
  });

  it('is closed at its other addresses too, and says which one is open', () => {
    expect(matchSite('twitter.com', closed)).toEqual({ site: 'x.com', at: 'twitter.com' });
    expect(matchSite('www.vinted.nl', ['vinted.com'])).toEqual({ site: 'vinted.com', at: 'vinted.nl' });
  });

  it('never covers a different site that merely ends the same', () => {
    for (const host of ['notreddit.com', 'box.com', 'wikipedia.org', 'menu.nl', 'reddit.com.example.org']) expect(matchSite(host, closed)).toBeNull();
  });

  it('leaves music alone when YouTube is closed', () => {
    expect(matchSite('m.youtube.com', ['youtube.com'])?.site).toBe('youtube.com');
    expect(matchSite('music.youtube.com', ['youtube.com'])).toBeNull();
    expect(matchSite('music.youtube.com', ['music.youtube.com'])?.site).toBe('music.youtube.com');
  });

  it('has one name and one logo, whatever address was typed', () => {
    expect(siteKey('twitter.com')).toBe('x.com');
    expect(siteKey('vinted.be')).toBe(siteKey('vinted.nl'));
    expect(siteKey('nu.nl')).toBe('nu.nl');
    expect(siteName('vinted.nl')).toBe('Vinted');
    expect(siteName('nu.nl')).toBe('nu.nl');
    expect(siteLogo('twitter.com').apps).toContain('com.twitter.android');
    expect(siteLogo('nu.nl')).toEqual({ apps: [], colors: null });
  });
});

describe('the back door', () => {
  it('knows which app a website belongs to, only for the apps that count', () => {
    expect(appBehind('www.tiktok.com', [TT, YT])).toEqual({ packageName: TT, at: 'tiktok.com' });
    expect(appBehind('vm.tiktok.com', [TT])?.packageName).toBe(TT);
    expect(appBehind('www.tiktok.com', [YT])).toBeNull();
    expect(appBehind('nottiktok.com', [TT])).toBeNull();
    expect(appBehind('', [TT, YT])).toBeNull();
  });

  it('is not about music, or about someone who makes videos', () => {
    expect(appBehind('m.youtube.com', [YT])).toEqual({ packageName: YT, at: 'youtube.com' });
    expect(appBehind('youtu.be', [YT])).toEqual({ packageName: YT, at: 'youtu.be' });
    expect(appBehind('music.youtube.com', [YT])).toBeNull();
    expect(appBehind('studio.youtube.com', [YT])).toBeNull();
  });

  it('has a website for every app with one, and none for a game', () => {
    expect(siteOfApp(TT)?.hosts[0]).toBe('tiktok.com');
    expect(siteOfApp('com.king.candycrushsaga')).toBeNull();
  });
});

describe('the rules for while Protecturtle is not running', () => {
  /** As ForegroundBus.GuardRule reads them. */
  const read = (line: string) => {
    const [name, domains, tlds, contains, tokens, not] = line.split('|');
    return { name, domains: domains!.split(','), rest: [tlds, contains, tokens], not: not!.split(',').filter(Boolean) };
  };

  it('has six parts for every closed site and every app with a back door', () => {
    const lines = encodeSiteRules(['twitter.com', 'nu.nl'], [TT, YT, 'com.king.candycrushsaga']);
    for (const line of lines) expect(line.split('|')).toHaveLength(6);
    expect(lines.map(read)).toEqual([
      { name: 'hole:twitter.com', domains: ['twitter.com', 'x.com'], rest: ['', '', ''], not: [] },
      { name: 'hole:nu.nl', domains: ['nu.nl'], rest: ['', '', ''], not: [] },
      { name: `door:${TT}`, domains: ['tiktok.com'], rest: ['', '', ''], not: [] },
      { name: `door:${YT}`, domains: ['youtube.com', 'youtu.be'], rest: ['', '', ''], not: ['music.youtube.com', 'studio.youtube.com'] },
    ]);
  });

  it('is empty when nothing is closed', () => {
    expect(encodeSiteRules([], [])).toEqual([]);
  });
});

describe('the sites we know', () => {
  it('each have an address that can be typed, and belong to one site only', () => {
    const hosts = KNOWN_SITES.flatMap((s) => s.hosts);
    for (const h of hosts) expect(normalizeSite(h)).toBe(h);
    expect(new Set(hosts).size).toBe(hosts.length);
    const apps = KNOWN_SITES.flatMap((s) => s.apps);
    expect(new Set(apps).size).toBe(apps.length);
  });

  it('are the ones on the beach, under their own name, and none of them is a deep hole', () => {
    for (const site of [...HOLES.en, ...HOLES.nl, ...APP_HOLES]) {
      expect(siteKey(site)).toBe(site);
      expect(siteName(site)).not.toBe(site);
      expect(categoryOf(site)).toBeNull();
    }
  });
});
