import type { Language } from '@/i18n';

/**
 * The sites we know by name (docs/TURTLE.md, "Rabbit holes"): which ones have a
 * hole on the beach from the start, what they are called, and which app each is
 * the website of. Data only; the rules are in src/lib/sites.ts.
 */
export type KnownSite = {
  name: string;
  /** Its addresses, the main one first. Each covers everything under it: old.reddit.com. */
  hosts: readonly string[];
  /** The apps it is the website of. The first one with a logo (brandIcons.ts) gives it its logo. */
  apps: readonly string[];
  /** Under one of its addresses, but something else. */
  not?: readonly string[];
  /** No logo of its own: its first letter, in its colors. */
  colors?: { bg: string; fg: string };
};

export const KNOWN_SITES: readonly KnownSite[] = [
  { name: 'TikTok', hosts: ['tiktok.com'], apps: ['com.zhiliaoapp.musically', 'com.ss.android.ugc.trill', 'com.zhiliaoapp.musically.go'] },
  { name: 'Instagram', hosts: ['instagram.com'], apps: ['com.instagram.android', 'com.instagram.lite'] },
  { name: 'YouTube', hosts: ['youtube.com', 'youtu.be'], apps: ['com.google.android.youtube'], not: ['music.youtube.com', 'studio.youtube.com'] },
  { name: 'Snapchat', hosts: ['snapchat.com'], apps: ['com.snapchat.android'] },
  { name: 'X', hosts: ['x.com', 'twitter.com'], apps: ['com.twitter.android'] },
  { name: 'Facebook', hosts: ['facebook.com'], apps: ['com.facebook.katana', 'com.facebook.lite'] },
  { name: 'Threads', hosts: ['threads.com', 'threads.net'], apps: ['com.instagram.barcelona'] },
  { name: 'Reddit', hosts: ['reddit.com'], apps: ['com.reddit.frontpage'] },
  {
    name: 'Pinterest',
    hosts: ['pinterest.com', 'pinterest.co.uk', 'pinterest.ca', 'pinterest.com.au', 'pinterest.ie', 'pinterest.nz', 'pinterest.de', 'pinterest.at', 'pinterest.ch', 'pinterest.fr', 'pinterest.es', 'pinterest.it'],
    apps: ['com.pinterest'],
  },
  { name: 'Twitch', hosts: ['twitch.tv'], apps: ['tv.twitch.android.app'] },
  { name: '9GAG', hosts: ['9gag.com'], apps: ['com.ninegag.android.app'] },
  { name: 'Tumblr', hosts: ['tumblr.com'], apps: ['com.tumblr'] },
  { name: 'Discord', hosts: ['discord.com'], apps: ['com.discord'] },
  { name: 'Bluesky', hosts: ['bsky.app'], apps: ['xyz.blueskyweb.app'] },
  { name: 'Netflix', hosts: ['netflix.com'], apps: ['com.netflix.mediaclient'] },
  { name: 'Tinder', hosts: ['tinder.com'], apps: ['com.tinder'] },
  {
    name: 'Vinted',
    hosts: ['vinted.com', 'vinted.nl', 'vinted.be', 'vinted.co.uk', 'vinted.ie', 'vinted.de', 'vinted.at', 'vinted.fr', 'vinted.es', 'vinted.it'],
    apps: ['fr.vinted'],
  },
  { name: 'Shein', hosts: ['shein.com', 'shein.co.uk'], apps: ['com.zzkko'], colors: { bg: '#000000', fg: '#FFFFFF' } },
  { name: 'Temu', hosts: ['temu.com'], apps: ['com.einnovation.temu'], colors: { bg: '#FB7701', fg: '#FFFFFF' } },
  { name: 'Dumpert', hosts: ['dumpert.nl'], apps: [], colors: { bg: '#4C9A2A', fg: '#FFFFFF' } },
];

/** On the beach only for who does not have the app in the agreement: the app is gone, the website is not. */
export const APP_HOLES = ['tiktok.com', 'instagram.com', 'youtube.com'] as const;

/** On the beach for everyone, always in this order: a hole never moves. */
export const HOLES: Record<Language, readonly string[]> = {
  en: ['reddit.com', 'x.com', 'pinterest.com', '9gag.com', 'tumblr.com', 'vinted.com', 'shein.com', 'temu.com'],
  nl: ['reddit.com', 'x.com', 'pinterest.com', '9gag.com', 'dumpert.nl', 'vinted.com', 'shein.com', 'temu.com'],
};
