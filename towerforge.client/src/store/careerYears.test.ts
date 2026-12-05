// Year in Review across imports, through the import and the real store: a
// file without WrappedStats (cut short inside it — engine/exportText.ts — or
// renamed by a game update) keeps the years already imported; a whole file
// replaces them. Made-up exports.

import { describe, expect, it } from 'vitest';
import { useGameStore } from './useGameStore';
import { parseGameExport } from '../engine/gameExport';
import { readExportText } from '../engine/exportText';
import { makeExport } from '../test/makeExport';

const store = () => useGameStore.getState();
const years = () => store().career?.years.map(y => y.Year);
// A 29.1.3+ file (ExportVersion) with the lifetime totals, WrappedStats last like the game's.
const file = (fields: Record<string, unknown>) => makeExport({ ExportVersion: 1, TotalCoinsEarned: 1e18, ...fields });

describe('Year in Review across imports', () => {
    it('keeps the years when the file lacks WrappedStats, and takes them from a file that has them', () => {
        store().applyGameImport(parseGameExport(file({ WrappedStats: [{ Year: 2025, TournamentAmount: 3 }] })));
        expect(years()).toEqual([2025]);

        store().applyGameImport(parseGameExport(file({ TotalCoinsEarned: 2e18 })));
        expect(years()).toEqual([2025]);
        expect(store().career?.totals.CoinsEarned).toBe(2e18);

        store().applyGameImport(parseGameExport(file({ WrappedStats: [] })));
        expect(years()).toEqual([]);
    });

    it('imports a file cut short inside WrappedStats with the rest of it', () => {
        store().applyGameImport(parseGameExport(file({ WrappedStats: [{ Year: 2025, TournamentAmount: 3 }] })));
        const text = JSON.stringify(file({ TotalCoinsEarned: 3e18, WrappedStats: [{ Year: 2026, TournamentAmount: 12 }] }), null, 2);
        const read = readExportText(text.slice(0, text.indexOf('"TournamentAmount": 12') + 20));
        expect(read).toMatchObject({ ok: true, cutShort: true });
        if (!read.ok) return;
        store().applyGameImport(parseGameExport(read.value as Record<string, unknown>));
        expect(store().career?.totals.CoinsEarned).toBe(3e18);
        expect(years()).toEqual([2025]);
    });
});
