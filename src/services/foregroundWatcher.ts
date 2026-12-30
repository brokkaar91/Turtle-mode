import { AppState, Platform } from 'react-native';
import { router, type Href } from 'expo-router';

import { AI_HOSTS, categoryFor, isNeverPaused } from '@/data/apps';
import { appName, looksLikePackageName } from '@/lib/appName';
import { SITE_GUARD_ENABLED } from '@/config/features';
import { isPauseAbandoned, staysInApp } from '@/lib/pauseDecision';
import { pauseShape } from '@/lib/firmness';
import { activeApps } from '@/lib/premium';
import { appBehind, encodeSiteRules, matchSite, siteOfApp, type SiteMatch } from '@/lib/sites';
import { categoryOf, encodeCategoryRules, type SiteCategory } from '@/lib/siteCategories';
import { activeCategories } from '@/lib/siteGuard';
import {
  getApp,
  getSetting,
  listApps,
  loadLabArms,
  openCountToday,
  saveLabArms,
  updatePauseOutcome,
} from '@/db/repositories';
import { dayKey } from '@/lib/day';
import { isSuccess, updateArm } from '@/lib/lab';
import { HOME_SCREEN, TurtleNative, SCREEN_OFF, type BrowserUrlEvent, type ForegroundEvent } from '@/native/TurtleNative';
import { dealStateOf, firstDeal, lastMinute, settleVisit, stopDealWatch, timerCame, timerMissed, watchDeal, type InApp } from '@/services/deal';
import { useDeal } from '@/store/deal';
import { useInstead } from '@/store/instead';
import { graceKey, readPauseWindows, usePause } from '@/store/pause';
import { isPremium } from '@/store/premium';
import { useAppIcons } from '@/store/icons';
import { useSettings } from '@/store/settings';
import { currentSiteGuard } from '@/store/siteGuard';
import { useUsage } from '@/store/usage';
import { isNightHour } from '@/theme/night';
import { tickTimeLeftWidget } from '@/widgets/timeLeftState';

/**
 * The bridge between the native detector and the pause flow.
 *
 * The native side only says "this package came to the foreground". Every
 * decision — whether to pause, how long, whether the budget or a hard block
 * applies — is made here in TypeScript (CLAUDE.md rule 10).
 *
 * One visit, from start to end (docs/TURTLE.md):
 *
 *   an app opens → what does the agreement say about it now? Back within a minute: nothing.
 *   Else the shield: choose it, or it is closed (the evening, a set time, used up)
 *   in the app → the user is `inside` (enterApp) and its time counts; a message
 *            a minute before the minutes in one go are over, and then the shield is back
 *   another app, the home screen, the screen off, Protecturtle itself, a shield
 *            over it → they left (leaveApp), and the time stands still
 *
 * The back door: the website of an app counts as that app, while they closed it
 * (src/holes/BackDoor.tsx). Its address in a browser is an opening like any other,
 * `via` that browser, and another address there is leaving it.
 *
 * Every app switch goes through one queue, in the order it happened, so two
 * quick ones can never decide against each other.
 */

/** Ignore a repeat of the same package within this window. */
const DEBOUNCE_MS = 1200;

/** The home screen this soon after our pause came up still belongs to opening the app. */
const HOME_SETTLE_MS = 700;

/** An app switch that takes longer than this to handle must not hold up the ones after it. */
const HANDLE_TIMEOUT_MS = 10_000;

/** Leaving an app refreshes the numbers at most this often … */
const REFRESH_EVERY_MS = 60_000;
/** … and coming to the home screen, where the widget is, nearly always. */
const HOME_REFRESH_EVERY_MS = 5_000;

type Current = { packageName: string; since: number; watched: boolean } | null;

let current: Current = null;
let lastHandledAt = 0;
let lastHandledPackage = '';
let lastRefreshAt = 0;
/** A chosen app was used since the numbers were read. */
let numbersStale = false;

/** An app the user is in without a pause in the way. */
type Inside = InApp;
let inside: Inside | null = null;

/** The app or site the pause or block screen on top now is about. */
type Over = Inside & { kind: 'pause' | 'site'; /** For a site: the browser they were in, if that is a visit too. */ resume: Inside | null };
let over: Over | null = null;

/** The website of an app of the agreement that is open in a browser: being there is being in that app. */
type Door = { browser: string; packageName: string; /** Its address, for the shield. */ at: string };
let door: Door | null = null;
/** The apps this holds for: the back door is closed, and we know their website. */
let doorApps: string[] = [];
/** The address each browser said last. */
const lastHost: Record<string, string> = {};
/** After "New tab" a browser can still say the old address for a moment. */
let leftTab: { browser: string; host: string; until: number } | null = null;
const TAB_SETTLE_MS = 2500;
/** Every app that can get a shield, as Android was told. */
let watchedNow: ReadonlySet<string> = new Set();

/** What is in front right now, as last reported; known at once, before its turn in the queue. */
let front: string | null = null;

let subscriptions: { remove: () => void }[] = [];
/** When a pause or overlay we opened came up; null while none is on screen. */
let pauseShownAt: number | null = null;
/** Its screen, until it is answered or left. */
let shield: Href | null = null;
/**
 * Our screens, from the moment they are there. Android can throw them away while
 * this JavaScript goes on, and makes new ones for the next shield. So detection
 * does not hang on them, and a shield that is up belongs on the new ones too.
 * (Seen on Android, 2026-12-30: an app was opened just then, and Today stood in
 * front of it instead of the shield.)
 */
let screens: object | null = null;
/** The ones the shield was put on. */
let shieldOn: object | null = null;
/**
 * Set from the moment we start deciding until the pause is up. Deciding reads
 * the database, so without this two quick events could open two pauses.
 */
let pausePending = false;
/**
 * While the think timer runs, the user is invited to think "anywhere" — a
 * notes app included — so leaving is not abandoning. Until this time.
 */
let thinkingUntil = 0;
/** Browser AI: when each browser was last handled, since its URL repeats. */
const lastBrowserAt: Record<string, number> = {};
/** Website blocking: the sites on the user's list. */
let blockedSites: string[] = [];

/** The site categories that are switched on (gambling, adult), kept for the address-bar events. */
let guardCategories: SiteCategory[] = [];

/** A gambling or adult site is open in a browser: its own block screen (PK5). */
async function showSiteBlock(packageName: string, category: SiteCategory): Promise<void> {
  if (busy()) return;
  pausePending = true;
  try {
    if (!(await mayComeUp())) return;
    if (!(await TurtleNative.showPause(packageName, 'site-blocked')) && TurtleNative.available) return;
    shown({ packageName, label: '', kind: 'site', resume: inside }, { pathname: '/pause/site-blocked', params: { package: packageName, category } });
  } finally {
    pausePending = false;
  }
}

/** An app switch, or the website of an app of the agreement in a browser. */
type Switch = ForegroundEvent & { via?: string };

/** The browser that shows the website of an app counts as that app. Anywhere else than there, that is behind them. */
function throughDoor(event: Switch): Switch {
  if (!door || event.via) return event;
  if (event.packageName === door.browser) {
    // Coming back from under a shield the tab may be another one: its address comes right after this.
    return pauseShownAt === null ? { ...event, packageName: door.packageName, via: door.browser, watched: true } : event;
  }
  // The screen can go off on it: then it is still there on waking.
  if (event.packageName !== SCREEN_OFF && event.source !== 'timer') door = null;
  return event;
}

/**
 * The address bar of a browser says something, read because they closed
 * something there. It is read on every change of the page, so the same address
 * comes again and again; one that is empty is a new tab.
 */
async function sawSite({ packageName: browser, host, timestamp }: BrowserUrlEvent): Promise<void> {
  if (leftTab?.browser === browser && leftTab.host === host && timestamp < leftTab.until) return;
  lastHost[browser] = host;
  // Gambling and 18+ sites come first: they are blocked, not paused.
  const guarded = guardCategories.length > 0 ? categoryOf(host, guardCategories) : null;
  const isAi = !guarded && browserAiOn() && AI_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));
  const hole = guarded || isAi ? null : matchSite(host, blockedSites);
  const app = guarded || isAi || hole ? null : appBehind(host, doorApps);

  if (app) {
    const there = door?.browser === browser && door.packageName === app.packageName && inside?.packageName === app.packageName;
    door = { browser, ...app };
    // Moving around in it is no new opening, but its time may be over without the timer having come.
    if (there && !timerMissed(timestamp)) return;
    return onEvent({ packageName: app.packageName, via: browser, source: there ? 'timer' : 'accessibility', timestamp, watched: true });
  }
  // Another address in the same browser: the website of the app is left.
  if (door?.browser === browser) {
    door = null;
    await onEvent({ packageName: browser, source: 'accessibility', timestamp, watched: watchedNow.has(browser) });
  }
  if (!guarded && !isAi && !hole) return;
  // One question per visit.
  const key = `${browser}|${guarded ? 'guard' : isAi ? 'ai' : hole!.site}`;
  if (busy() || timestamp - (lastBrowserAt[key] ?? 0) < DEBOUNCE_MS) return;
  lastBrowserAt[key] = timestamp;
  if (guarded) await showSiteBlock(browser, guarded);
  // A browser tab on an AI site gets the same Think first question as the app.
  else if (isAi) await beginPause(browser, 'ai', undefined, { fromBrowser: true });
  // A site they closed gets a shield, like an app.
  else await beginPause(browser, 'scroll', undefined, { fromBrowser: true, hole: hole! });
}

function busy(): boolean {
  return pausePending || pauseShownAt !== null;
}

/**
 * Whether a screen of ours can come up over another app at all. From Android 10
 * a screen from the background is refused, silently, unless the accessibility
 * service is on or "Display over other apps" is allowed (only the backup needs
 * that one, so the setup does not ask for it). Without this the pause counted
 * as shown, and stood waiting for the next time Protecturtle was opened.
 */
async function mayComeUp(): Promise<boolean> {
  if (!TurtleNative.available || (Platform.OS === 'android' && Number(Platform.Version) < 29)) return true;
  const phone = await TurtleNative.getPermissionStatus();
  return phone.accessibility || phone.overlay;
}

/** A pause or block screen of ours is up now, over this app: whatever they were in stands still. */
function shown(what: Over, screen: Href): void {
  pauseShownAt = Date.now();
  over = what;
  shield = screen;
  shieldOn = null;
  void stopDealWatch(inside ? { packageName: inside.packageName, at: pauseShownAt } : undefined);
  inside = null;
  putUp();
}

/** The shield goes on the screens there are, once. */
function putUp(): void {
  if (!shield || !screens || shieldOn === screens) return;
  try {
    router.push(shield);
    shieldOn = screens;
  } catch {
    // These are on their way out: it goes on the next ones.
  }
}

/** Our screens are there. What comes back is for when they go: by then there can be newer ones. */
export function screensMounted(): () => void {
  const mine = {};
  screens = mine;
  return () => {
    if (screens === mine) screens = null;
  };
}

/** A shield is up, or waits for the screens that Android is making. */
export const shieldIsUp = (): boolean => shield !== null;

/** Every app switch waits its turn: see the top of this file. */
let events: Promise<void> = Promise.resolve();
function onEvent(reported: Switch): Promise<void> {
  // Not an app switch: a minute passed on the home screen, and a Focus runs.
  if (reported.source === 'widget') return tickTimeLeftWidget();
  const event = throughDoor(reported);
  if (event.source !== 'timer') front = event.via ?? event.packageName;
  events = events.then(async () => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const late = new Promise<void>((done) => {
      timer = setTimeout(done, HANDLE_TIMEOUT_MS);
    });
    try {
      await Promise.race([handleForeground(event), late]);
    } catch (e: unknown) {
      console.warn('An app switch could not be handled', e);
    } finally {
      clearTimeout(timer);
    }
  });
  return events;
}

let started: Promise<void> | null = null;

/**
 * Once, and then it goes on for as long as this JavaScript does: when only our
 * screens are closed (swiped away, or Android needed the memory) the minutes
 * run on, and so does the backup. Called again when there are new screens.
 */
export function startForegroundWatcher(): Promise<void> {
  if (started) return started.then(goOn);
  started = begin().catch((e: unknown) => {
    started = null;
    throw e;
  });
  return started;
}

/** New screens, and everything else is as it was: a shield is on its way to them, or someone opened Protecturtle. */
async function goOn(): Promise<void> {
  await syncNativeWatchLists();
  putUp();
  await TurtleNative.start();
  if (AppState.currentState === 'active') await ownAppOpened();
}

async function begin(): Promise<void> {
  removeSubscriptions();

  // What Android closing the app must not erase: the windows given before.
  await Promise.all([readPauseWindows(), useDeal.getState().load(), useInstead.getState().load()]);
  await settleVisit();
  await syncNativeWatchLists();
  await TurtleNative.start();

  const foreground = TurtleNative.onForeground((e) => void onEvent(e));
  if (foreground) subscriptions.push(foreground);

  const browser = TurtleNative.onBrowserUrl((e) => void sawSite(e).catch((err: unknown) => console.warn('An address could not be handled', err)));
  if (browser) subscriptions.push(browser);

  // A watched app was opened while this JavaScript was not running (after a
  // reboot, or once Android had closed the app). The native side brought the
  // app up for it and left the package here for us to decide on.
  const pending = await TurtleNative.consumePendingPause();
  // A closed website, opened while nothing was listening: "site|rule|browser|address". What it means is worked out here.
  const site = pending?.startsWith('site|') ? pending.split('|') : null;
  if (site?.[2] && site[3]) {
    front = site[2];
    await sawSite({ packageName: site[2], host: site[3], timestamp: Date.now() });
    if (!busy()) await TurtleNative.closePause();
  } else if (pending) {
    await onEvent({
      packageName: pending,
      source: 'accessibility',
      timestamp: Date.now(),
      watched: true,
    });
    // Nothing to show after all (a grace window, a module switched off): step
    // back out of the way to the app the user opened.
    if (!busy()) await TurtleNative.closePause();
  }
}

function removeSubscriptions(): void {
  subscriptions.forEach((s) => s.remove());
  subscriptions = [];
}

/**
 * The chosen apps that are really paused: all of them with Premium, one
 * (plus every AI app) without (src/lib/premium.ts).
 */
function pausedApps(apps: { package: string; category: string; selected: boolean }[]): Set<string> {
  const { baseline, freeApp } = useSettings.getState();
  return activeApps(apps, isPremium(), baseline?.perAppDailyMinutes ?? {}, freeApp);
}

/** The chosen apps of the agreement. AI apps are not in it: they have Think first, while that is on. */
function split(apps: { package: string; category: string; selected: boolean }[]): { deals: string[]; thinkFirst: string[] } {
  const ai = new Set(apps.filter((a) => a.category === 'ai').map((a) => a.package));
  const all = [...pausedApps(apps)];
  return { deals: all.filter((p) => !ai.has(p)), thinkFirst: useSettings.getState().isModuleOn('ai') ? all.filter((p) => ai.has(p)) : [] };
}

/**
 * AI sites in the browser get Think first only while Think first itself is on:
 * switching Think first off (Settings → Your apps) means no question anywhere,
 * and the address bar is no longer read for it.
 */
function browserAiOn(): boolean {
  const settings = useSettings.getState();
  return settings.isModuleOn('ai') && settings.isModuleOn('browserAi');
}

/**
 * Tell the native side which packages to react to, and — separately — the far
 * smaller list whose window content it may read. Content reading happens only
 * while Browser AI or website blocking is on (CLAUDE.md rule 2).
 */
export async function syncNativeWatchLists(): Promise<void> {
  const settings = useSettings.getState();
  const apps = useUsage.getState().apps;

  // Every app of the agreement, at any hour: while they are in it, it is quiet (setQuietUntil).
  const { deals, thinkFirst } = split(apps);
  await useDeal.getState().cover(deals, () => firstDeal(deals));
  watchedNow = new Set([...deals, ...thinkFirst]);
  await TurtleNative.setWatchedPackages([...watchedNow]);
  // While Protecturtle is not running, the native side may bring it forward only for these.
  await TurtleNative.setWakeRules([...watchedNow]);

  // Only the browsers' address bar is ever read; no other app is looked into.
  const contentPackages: string[] = [];
  // And only while something is closed there: a site of their own list, the back
  // door, gambling or 18+ sites (src/lib/siteGuard.ts), or AI sites (Browser AI).
  blockedSites = settings.isModuleOn('websites') ? await getSetting<string[]>('blockedSites', []) : [];
  doorApps = settings.isModuleOn('backDoor') ? deals.filter((p) => siteOfApp(p)) : [];
  if (door && !doorApps.includes(door.packageName)) door = null;
  guardCategories = SITE_GUARD_ENABLED ? activeCategories(await currentSiteGuard()) : [];
  await TurtleNative.setGuardRules([...encodeCategoryRules(guardCategories), ...encodeSiteRules(blockedSites, doorApps)]);
  if (browserAiOn() || blockedSites.length > 0 || doorApps.length > 0 || guardCategories.length > 0) {
    const { BROWSER_PACKAGES } = await import('@/data/apps');
    contentPackages.push(...BROWSER_PACKAGES);
  }
  await TurtleNative.setContentReadingPackages([...new Set(contentPackages)]);
}

async function handleForeground(event: Switch): Promise<void> {
  const { packageName, timestamp, via } = event;

  // The timer: the same app is still in front, and its time is (nearly) over.
  // Not an app switch, so nothing else below applies.
  if (event.source === 'timer') {
    timerCame();
    await handleDue(packageName);
    return;
  }

  // The screen went off: whatever was open is left, but a pause on screen stays
  // where it is for when the screen comes back.
  if (packageName === SCREEN_OFF) {
    await leaveApp(timestamp, null);
    return;
  }

  // The home screen: the app is left, and so is a pause that was not answered.
  if (packageName === HOME_SCREEN) {
    if (pauseShownAt !== null && timestamp - pauseShownAt > HOME_SETTLE_MS) abandonPause();
    await leaveApp(timestamp, null);
    homeScreenShown(timestamp);
    return;
  }

  // Moving around inside the app you are already in is not opening it again, but
  // its time may be over without the timer having come.
  if (inside && staysInApp(inside.packageName, packageName)) {
    // From the app to its website, or back: the same minutes, with another app in front.
    if (inside.via !== via) enterApp({ packageName, label: inside.label, ...(via ? { via } : {}) });
    else if (timerMissed(timestamp)) await handleDue(packageName);
    return;
  }

  // The app underneath can still open a window of its own while our pause is
  // plainly in front (a slow start), or on its way to screens that are being
  // made: that is not the user going back to it.
  const underneath = over !== null && (over.via ?? over.packageName) === (via ?? packageName);
  if (pauseShownAt !== null && underneath && (AppState.currentState === 'active' || screens === null)) return;

  // Thinking first, then going to the AI app: that is the "tried it myself
  // first" the think timer is for, so it is recorded as such.
  const thinking = pauseShownAt !== null && timestamp < thinkingUntil;
  const active = usePause.getState().active;
  if (thinking && active && packageName === active.packageName) {
    // Keep the usage books straight, as for any other app switch.
    if (current && current.packageName !== packageName) await closeCurrent(timestamp);
    current = { packageName, since: timestamp, watched: event.watched };
    await usePause.getState().resolve('opened', { alternative: 'thought-first' });
    pauseScreenClosed();
    closePauseRoutes();
    return;
  }

  // Our own app is never reported, so an app switch while our pause is up means
  // the user left it without choosing. Forget that pause, or no app would ever
  // be paused again. Another watched app in front settles it at once: a link
  // that opens the browser and then YouTube is a pause for YouTube.
  const elsewhere = event.watched && over !== null && !underneath;
  if (!thinking && pauseShownAt !== null && (elsewhere || isPauseAbandoned(pauseShownAt, timestamp))) abandonPause();

  await leaveApp(timestamp, packageName);

  if (isNeverPaused(packageName)) {
    current = null;
    return;
  }

  // An app the user did not select is still recorded as the current app — that
  // is how the previous app's session gets closed — but it is never paused.
  if (!event.watched) {
    current = { packageName, since: timestamp, watched: false };
    return;
  }

  // Our own pause coming to the front is not a new app to react to.
  if (busy()) return;

  if (packageName === lastHandledPackage && timestamp - lastHandledAt < DEBOUNCE_MS) return;
  lastHandledPackage = packageName;
  lastHandledAt = timestamp;

  current = { packageName, since: timestamp, watched: true };

  const app = await getApp(packageName);
  const category = (app?.category ?? categoryFor(packageName)) === 'ai' ? 'ai' : 'scroll';
  await beginPause(packageName, category, app?.label, via ? { via } : {});
}

/** The user is in this app now, without a shield in the way: from here its time counts. */
function enterApp(app: Inside): void {
  inside = app;
  void watchDeal(app);
}

/** The app that was open is not in front any more; `to` is what is, or null (home, screen off, Protecturtle). */
async function leaveApp(at: number, to: string | null): Promise<void> {
  const was = inside;
  inside = null;
  // Opening the last app again after being somewhere else is a real opening,
  // not the same report twice.
  if (to !== lastHandledPackage) lastHandledPackage = '';
  if (was) {
    await stopDealWatch({ packageName: was.packageName, at });
    // Only for Think first: back within a minute is the same visit.
    if (categoryFor(was.packageName) === 'ai') await usePause.getState().leftApp(was.packageName, at);
  }
  if (current && current.packageName !== to) await closeCurrent(at);
}

/**
 * Protecturtle itself came to the front. Our own app is never reported as an app
 * switch, so the root layout says so; a pause of ours coming up is not it.
 */
export function ownAppOpened(now = Date.now()): Promise<void> {
  if (busy()) return Promise.resolve();
  front = null;
  events = events
    .then(async () => {
      if (!busy()) await leaveApp(now, null);
    })
    .catch(() => undefined);
  return events;
}

/**
 * The minutes in one go are nearly over, or they are: or the day is used up, the
 * evening or a set time began, or the emergency minutes are up, with the app still in front. Behind a pause of ours
 * (a website, say) it waits: going back to the app asks again.
 */
async function handleDue(packageName: string): Promise<void> {
  // Nothing known: Protecturtle started again while they were in it, and Android says they still are.
  if (busy() || (inside !== null && inside.packageName !== packageName)) return;
  await beginPause(packageName, 'scroll', inside?.label, { due: true, ...(inside?.via ? { via: inside.via } : {}) });
}

/**
 * The name the block screens show: the stored one, else the name Android gives
 * the app, never its system name. An app that is only in a block was never
 * chosen, so it has no stored name (Geoff, 2026-09-29: "com.…" on a block screen).
 */
async function nameOf(packageName: string, ...names: (string | undefined)[]): Promise<string> {
  const icons = useAppIcons.getState();
  if (!icons.loaded && !names.some((n) => n && !looksLikePackageName(n))) {
    await icons.load().catch(() => undefined);
  }
  return appName(packageName, ...names, useAppIcons.getState().labels[packageName]);
}

type PauseOptions = {
  fromBrowser?: boolean;
  /** A site they closed themselves. */
  hole?: SiteMatch;
  /** The website of the app, in this browser. */
  via?: string;
  /** The app was open already and its time is over: no new opening. */
  due?: boolean;
};

/** Work out what this app deserves right now, and show it. */
async function beginPause(packageName: string, category: 'scroll' | 'ai', label?: string, opts: PauseOptions = {}): Promise<void> {
  if (busy()) return;
  pausePending = true;
  try {
    await decideAndShow(packageName, category, label, opts);
  } finally {
    pausePending = false;
  }
}

async function decideAndShow(packageName: string, category: 'scroll' | 'ai', label: string | undefined, { fromBrowser = false, hole, via, due = false }: PauseOptions): Promise<void> {
  // Windows survive Android closing the app: read back once, then kept in memory.
  await readPauseWindows();
  if (category === 'scroll' && !hole) await decideDeal(packageName, label, due, via);
  else await askFirst(packageName, category, label, hole ?? null, fromBrowser);
}

/**
 * A website on the user's list, or an AI app or site with Think first: a pause
 * of its own, and ten minutes after "Open anyway".
 */
async function askFirst(packageName: string, category: 'scroll' | 'ai', label: string | undefined, hole: SiteMatch | null, fromBrowser: boolean): Promise<void> {
  const site = hole?.site ?? null;
  const settings = useSettings.getState();
  const pause = usePause.getState();
  const apps = await listApps();
  // A site is asked about by its own address, also when its browser is one of their apps.
  const about: Inside = { packageName, label: hole?.at ?? (await nameOf(packageName, apps.find((a) => a.package === packageName)?.label, label)) };
  /** Nothing to ask: an app is simply open, a site is part of the visit to the browser. */
  const letIn = () => {
    if (!site && !fromBrowser) enterApp(about);
  };
  const on = site ? settings.isModuleOn('websites') : settings.isModuleOn('ai') && (fromBrowser || pausedApps(apps).has(packageName));
  const key = graceKey(packageName, site);
  if (!on || (pause.graceUntilFor(key)?.getTime() ?? 0) > Date.now()) return letIn();
  // Already somewhere else, or nothing of ours can come up.
  if (front !== null && front !== packageName) return;
  if (!(await mayComeUp())) return letIn();

  await pause.begin({
    site,
    packageName,
    appLabel: about.label,
    category,
    shape: pauseShape(settings.firmness[category === 'ai' ? 'ai' : 'scroll'], await openCountToday(key)),
    isNight: settings.nightModeEnabled && isNightHour(new Date()),
  });
  const route = category === 'ai' ? 'think-first' : 'site';
  if (!(await TurtleNative.showPause(packageName, route)) && TurtleNative.available) {
    // We cannot show anything, so do not leave a half-finished pause recorded.
    await pause.resolve('opened');
    return letIn();
  }
  // A site opens inside the browser: that visit goes on after the choice.
  shown({ ...about, kind: site ? 'site' : 'pause', resume: site ? inside : null }, `/pause/${route}`);
}

/**
 * What the sentence says about this app now. Nothing while the visit goes on;
 * else the shield, which says itself which word of the sentence applies.
 * `due`: the app was open already and the timer went off, so it is no new opening.
 */
async function decideDeal(packageName: string, label: string | undefined, due: boolean, via?: string): Promise<void> {
  const settings = useSettings.getState();
  const pause = usePause.getState();
  const apps = await listApps();
  const app = apps.find((a) => a.package === packageName);
  const about: Inside = { packageName, label: await nameOf(packageName, app?.label, label), ...(via ? { via } : {}) };
  const moment = split(apps).deals.includes(packageName) ? await dealStateOf(packageName) : null;
  if (!moment) {
    // Taken off the list, or resting on the free version: nothing to wait for.
    inside = about;
    return;
  }
  if (moment.state.kind === 'open') {
    // The timer, and still open: this is the last minute.
    if (due) void lastMinute(about.label, moment.state.until);
    enterApp(about);
    return;
  }
  // Already somewhere else, or another site in that browser. That goes for a browser that is one of
  // their apps as well: when the website of another one turned out to be open in it, that one is next.
  if (front !== null && front !== (via ?? packageName)) return;
  if (via ? door?.packageName !== packageName : door?.browser === packageName) return;
  // Nothing of ours can come up: the app is simply open.
  if (!(await mayComeUp())) {
    if (!due) enterApp(about);
    return;
  }
  // Only an opening is written down: the shield after the minutes in one go is about the same one.
  if (!due) {
    const night = settings.nightModeEnabled && isNightHour(new Date());
    await pause.begin({ packageName, appLabel: about.label, category: 'scroll', shape: pauseShape(settings.firmness.scroll, 0), isNight: night });
  }
  if (!(await TurtleNative.showPause(packageName, 'deal')) && TurtleNative.available) {
    await pause.resolve('opened', { timed: true });
    if (!due) enterApp(about);
    return;
  }
  shown({ ...about, kind: 'pause', resume: null }, { pathname: '/pause/deal', params: { package: packageName, label: about.label, over: due ? '1' : '0', ...(via && door ? { site: door.at } : {}) } });
}

/** The think timer started: leaving to think elsewhere is fine for a while. */
export function thinkingStarted(seconds: number): void {
  thinkingUntil = Date.now() + (seconds + 60) * 1000;
}

export { openInEmergency } from './emergency';

/**
 * The previous app lost the foreground. For a pause the user chose to open,
 * tell the lab whether they were out again within 2 minutes.
 *
 * Screen time itself is not recorded here: Android's usage log is the source of
 * truth (src/services/usage.ts). Recording it from these events used to miss
 * everything while the app's JavaScript was not running.
 */
async function closeCurrent(at: number): Promise<void> {
  if (!current) return;
  const { packageName, since, watched } = current;
  current = null;

  const duration = at - since;

  const active = usePause.getState().active;
  if (active && active.packageName === packageName && active.arm) {
    await updatePauseOutcome(active.id, { openDurationMs: duration });
    const arms = await loadLabArms();
    const next = arms.map((a) => (a.id === active.arm ? updateArm(a, isSuccess('opened', duration)) : a));
    await saveLabArms(next);
  }

  // The numbers for the widgets, and for when Protecturtle is opened next. Reading
  // Android's log on every app switch of the whole phone would cost battery
  // for nothing: only after a watched app, and not every few seconds.
  if (!watched) return;
  numbersStale = true;
  if (at - lastRefreshAt >= REFRESH_EVERY_MS) refreshNumbers(at);
}

function refreshNumbers(at: number): void {
  lastRefreshAt = at;
  numbersStale = false;
  void useUsage.getState().refresh().catch(() => undefined);
}

/** The home screen is where the widget is: what it shows must be right when it comes up. */
function homeScreenShown(at: number): void {
  const newDay = useUsage.getState().today.key !== dayKey(new Date(at));
  if ((numbersStale || newDay) && at - lastRefreshAt >= HOME_REFRESH_EVERY_MS) refreshNumbers(at);
  else void tickTimeLeftWidget();
}

/** A pause screen is gone, so detection resumes. */
function pauseScreenClosed(): void {
  pauseShownAt = null;
  over = null;
  shield = null;
  thinkingUntil = 0;
  lastHandledAt = Date.now();
}

/**
 * Close whatever pause screen is up and hand the phone back: 'home' for "Do
 * something else", 'app' for every way of opening the app anyway, and 'tab' for
 * "New tab": the browser goes on in an empty one. Without that a closed site
 * stays open in its tab, and the shield is back with every opening of the browser.
 *
 * `router.dismissAll()` is not enough here: the pause screens are a stack of
 * their own, and from a later step (need → alternative, the think timer) it
 * only goes back to the first pause screen, which then stays behind, empty,
 * for the next time the user opens Protecturtle.
 */
export async function leavePause(to: 'home' | 'app' | 'tab'): Promise<void> {
  const was = over;
  pauseScreenClosed();
  if (to === 'app' && was) {
    // The user is in the app from this moment on, before Android says so: its
    // own event right after this must not be taken for a new opening.
    if (was.kind !== 'site') enterApp({ packageName: was.packageName, label: was.label, ...(was.via ? { via: was.via } : {}) });
    else if (was.resume) enterApp(was.resume);
  } else door = null;
  const browser = was?.via ?? was?.packageName;
  if (to === 'tab' && browser) {
    leftTab = { browser, host: lastHost[browser] ?? '', until: Date.now() + TAB_SETTLE_MS };
    // First the tab, over us, and then we step back: the old one is never seen.
    if (!(await TurtleNative.openEmptyTab(browser))) to = 'home';
  }
  if (to === 'home') await TurtleNative.goHome();
  else await TurtleNative.closePause();
  closePauseRoutes();
}

/** Close the pause screens and go somewhere in Protecturtle itself (Websites, say). */
export function leavePauseTo(path: '/settings/sites'): void {
  pauseScreenClosed();
  closePauseRoutes();
  try {
    router.push(path);
  } catch {
    // Navigation not mounted yet.
  }
}

function closePauseRoutes(): void {
  try {
    router.dismissTo(useSettings.getState().onboardingDone ? '/(tabs)/today' : '/');
  } catch {
    // Navigation not mounted yet: there is no pause screen to close either.
  }
}

/** The user walked away from a pause without choosing, to the home screen or another app. Nothing is recorded. */
function abandonPause(): void {
  pauseShownAt = null;
  over = null;
  shield = null;
  usePause.getState().clear();
  closePauseRoutes();
}
