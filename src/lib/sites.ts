import { KNOWN_SITES, type KnownSite } from '@/data/sites';

/**
 * Websites (docs/TURTLE.md, "Rabbit holes"). Two kinds stay in the way: a site
 * the user closed (a hole), and the website of an app of the agreement (the back
 * door). The accessibility service reads only the host in a supported browser's
 * address bar (BrowserUrlReader), and only while one of those is on (CLAUDE.md rule 2).
 */

/**
 * What the user typed, as a bare host: "https://www.Reddit.com/r/all" →
 * "reddit.com". Null when it cannot be a website address.
 */
export function normalizeSite(input: string): string | null {
  let v = input.trim().toLowerCase();
  if (v.length === 0 || /\s/.test(v)) return null;
  v = v.replace(/^[a-z]+:\/\//, '');
  v = v.split(/[/?#]/)[0] ?? '';
  v = v.replace(/^.*@/, '').replace(/:\d+$/, '').replace(/^www\./, '').replace(/\.$/, '');
  if (!v.includes('.')) return null;
  if (!/^[a-z0-9.-]+$/.test(v)) return null;
  if (v.startsWith('.') || v.startsWith('-') || v.includes('..')) return null;
  const tld = v.slice(v.lastIndexOf('.') + 1);
  if (tld.length < 2) return null;
  return v;
}

const bare = (host: string): string => host.trim().toLowerCase().replace(/^www\./, '').replace(/\.$/, '');

/** reddit.com covers old.reddit.com and m.reddit.com too, but never notreddit.com. */
const covers = (host: string, domain: string): boolean => host === domain || host.endsWith(`.${domain}`);

const known = (site: string): KnownSite | undefined => KNOWN_SITES.find((s) => s.hosts.includes(site));

/** One name for all addresses of a site: vinted.nl and vinted.be are the same hole. */
export const siteKey = (site: string): string => known(site)?.hosts[0] ?? site;

/** What people call it: "Reddit". An unknown one is its address. */
export const siteName = (site: string): string => known(site)?.name ?? site;

/** The package its logo is kept under (src/data/brandIcons.ts), and the colors of its letter without one. */
export const siteLogo = (site: string): { apps: readonly string[]; colors: { bg: string; fg: string } | null } => ({ apps: known(site)?.apps ?? [], colors: known(site)?.colors ?? null });

/** A site on the list, and the address of it that is open: "vinted.com" and "vinted.nl". */
export type SiteMatch = { site: string; at: string };

/** The closed site `host` belongs to, if any. A known one is closed at all its addresses. */
export function matchSite(host: string, closed: readonly string[]): SiteMatch | null {
  const h = bare(host);
  for (const site of closed) {
    if (known(site)?.not?.some((d) => covers(h, d))) continue;
    const at = [site, ...(known(site)?.hosts ?? [])].find((d) => covers(h, d));
    if (at) return { site, at };
  }
  return null;
}

// ------------------------------------------------------------------ the back door

/** The website of this app, or null when we know none. */
export const siteOfApp = (packageName: string): KnownSite | null => KNOWN_SITES.find((s) => s.apps.includes(packageName)) ?? null;

/** The app, among these, whose website `host` is: tiktok.com is TikTok. */
export function appBehind(host: string, apps: readonly string[]): { packageName: string; at: string } | null {
  const h = bare(host);
  for (const packageName of apps) {
    const site = siteOfApp(packageName);
    if (!site || site.not?.some((d) => covers(h, d))) continue;
    const at = site.hosts.find((d) => covers(h, d));
    if (at) return { packageName, at };
  }
  return null;
}

// ------------------------------------------------------------------ while Protecturtle is not running

/** The names the native side gives what it finds, and under which it is told to keep quiet for a while. */
export const holeKey = (site: string): string => `hole:${site}`;
export const doorKey = (packageName: string): string => `door:${packageName}`;

/**
 * The same for the native side, in the form of the rules for gambling and 18+
 * sites: "name|domains|tlds|contains|tokens|exceptions" (ForegroundBus.GuardRule).
 */
export function encodeSiteRules(closed: readonly string[], doorApps: readonly string[]): string[] {
  const rule = (name: string, domains: readonly string[], not: readonly string[] = []) => [name, domains.join(','), '', '', '', not.join(',')].join('|');
  return [
    ...closed.map((site) => rule(holeKey(site), [...new Set([site, ...(known(site)?.hosts ?? [])])], known(site)?.not)),
    ...doorApps.flatMap((p) => {
      const site = siteOfApp(p);
      return site ? [rule(doorKey(p), site.hosts, site.not)] : [];
    }),
  ];
}
