// ============================================================
//  TowerForge Companion — What's new
//  A few lines in players' words for each release worth telling
//  returning visitors about, newest first (CHANGELOG.md has the whole
//  story). Profile shows the ones a visitor hasn't seen once, until
//  closed; the footer's "What's new" lists them all. A first visit
//  starts as seen, so new players aren't told about changes to a site
//  they haven't used. Add an entry for the version the deploy makes
//  (deploy.ps1 bumps the middle number for features).
// ============================================================

import type { TabName } from './types/gameTypes';

export interface WhatsNewEntry {
    version: string;
    date: string;      // YYYY-MM-DD
    items: { text: string; tab?: TabName; link?: string }[];
}

export const WHATS_NEW: WhatsNewEntry[] = [
    {
        version: '2.14.0',
        date: '2026-12-23',
        items: [
            { text: 'Your 2026 in The Tower is on Profile until January 15, with a picture to share.', tab: 'profile', link: 'Profile' },
            { text: 'The December update’s prices are in: the last Dome Cooldown levels and the new perk labs. The Dome’s module substats count for survival.', tab: 'optimizer', link: 'Optimizer' },
            { text: 'Wall Health’s workshop prices were too high and are fixed. Poison Swamp’s Duration and Cooldown substats no longer import blank: import again to fill them in.' },
            { text: 'Ask AI understands seconds (“Golden Tower cooldown to 120s”), several currencies at once and how to survive longer.', tab: 'ai', link: 'Ask AI' },
        ],
    },
    {
        version: '2.13.0',
        date: '2026-12-08',
        items: [
            { text: 'The Dome is here: set its levels on Ultimate Weapons, and the Optimizer counts its Block for survival.', tab: 'uw', link: 'Ultimate Weapons' },
            { text: 'First Perk Choice now goes to 3 and Ban Perks to 9, as in the game’s December update.' },
        ],
    },
    {
        version: '2.12.3',
        date: '2026-11-20',
        items: [
            { text: 'Module shards import again: the game’s latest update renamed them in the export. Import again to bring yours in.' },
        ],
    },
    {
        version: '2.12.2',
        date: '2026-11-17',
        items: [
            { text: 'Optimizer: medals go to bots only, and nothing costing more than 3 days of your coins is suggested.', tab: 'optimizer', link: 'Optimizer' },
            { text: 'Assist Module Bonus labs now show up in the Optimizer and What If.' },
            { text: 'Cells an hour come from your newest runs on the tier you farm now.' },
        ],
    },
    {
        version: '2.12.0',
        date: '2026-11-14',
        items: [
            { text: 'Pictures to share: a new best wave, tier or tournament finish after an import, your week (Profile), your year (Career) and your trophy shelf.' },
            { text: 'Compare with a friend: open their share link to see who’s ahead.' },
            { text: 'Remind me: a notification when a lab finishes or a tournament starts.' },
            { text: 'Share links show your tier, best wave and league in Discord and Reddit.', tab: 'share', link: 'Share' },
            { text: 'Add TowerForge to your home screen to open it like an app.' },
            { text: 'Easier importing, an example account to look around, and Link imports by itself.', tab: 'importguide', link: 'Import Guide' },
        ],
    },
];

const SEEN_KEY = 'tf-seen-version';

const parts = (v: string) => v.split('.').map(n => Number(n) || 0);
export function compareVersions(a: string, b: string): number {
    const x = parts(a), y = parts(b);
    for (let i = 0; i < 3; i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) - (y[i] ?? 0);
    return 0;
}

// What a visitor who last saw `seen` hasn't been told, newest first (two releases at most).
export function unseen(entries: WhatsNewEntry[], seen: string | null, current: string): WhatsNewEntry[] {
    return entries
        .filter(e => compareVersions(e.version, current) <= 0 && (seen === null || compareVersions(e.version, seen) > 0))
        .sort((a, b) => compareVersions(b.version, a.version))
        .slice(0, seen === null ? 1 : 2);
}

export function seenVersion(): string | null {
    try { return localStorage.getItem(SEEN_KEY); } catch { return null; }
}

export function markSeen(version = __APP_VERSION__): void {
    try { localStorage.setItem(SEEN_KEY, version); } catch { /* told again next visit */ }
}

// At startup: a browser with no TowerForge data yet is a first visit.
export function noteFirstVisit(): void {
    try {
        if (localStorage.getItem(SEEN_KEY) === null && localStorage.getItem('tc_profile') === null && localStorage.getItem('tc_tiers') === null) markSeen();
    } catch {
        // Storage off: nothing is shown either.
    }
}
