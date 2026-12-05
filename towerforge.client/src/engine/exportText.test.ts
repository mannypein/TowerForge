// ============================================================
//  TowerForge Companion — Reading an export file's text: tests
//  Made-up files damaged the ways a copy can be: cut short (inside the
//  last field, WrappedStats, or earlier), padded, with text after the end,
//  or with bare NaN / Infinity.
// ============================================================

import { describe, expect, it } from 'vitest';
import { exportTextProblem, readExportText, repairNote } from './exportText';

// Laid out like the game's export: two-space indents, WrappedStats last.
const DATA = {
    ExportVersion: 1, Coins: 1e15, Gems: 500, UserName: 'Made-up "player" {x}',
    BattleHistory: [{ Tier: 9, Wave: 3000 }, { Tier: 10, Wave: 1500 }],
    WrappedStats: [{ Year: 2025, GameDemonModeDuration: 1234.5, Waves: 99999 }],
};
const FILE = JSON.stringify(DATA, null, 2) + '\n';
const BEFORE_LAST = Object.fromEntries(Object.entries(DATA).filter(([k]) => k !== 'WrappedStats'));

describe('readExportText', () => {
    it('reads a good file as it is, byte-order mark or not', () => {
        expect(readExportText(FILE)).toEqual({ ok: true, value: DATA, repaired: [], cutShort: false });
        expect(readExportText('\uFEFF' + FILE)).toMatchObject({ ok: true, repaired: [], cutShort: false });
    });

    it('says when the file is empty', () => {
        expect(readExportText('')).toEqual({ ok: false, problem: { kind: 'empty' } });
        expect(readExportText('\0\0  \n')).toEqual({ ok: false, problem: { kind: 'empty' } });
    });

    it('reads a file cut inside its last field, leaving that field out', () => {
        // Cut mid-number, like the player's copy (2026-12-05).
        const midNumber = FILE.slice(0, FILE.indexOf('1234.5') + 3);
        expect(readExportText(midNumber)).toEqual({ ok: true, value: BEFORE_LAST, repaired: [], cutShort: true });
        // Cut mid-string inside it, and with zero bytes after the cut.
        const midKey = FILE.slice(0, FILE.indexOf('GameDemon') + 4);
        expect(readExportText(midKey)).toMatchObject({ ok: true, value: BEFORE_LAST, cutShort: true });
        expect(readExportText(midNumber + '\0'.repeat(40))).toMatchObject({ ok: true, value: BEFORE_LAST, cutShort: true });
        // Only the closing brackets lost.
        expect(readExportText(FILE.slice(0, FILE.lastIndexOf(']') + 1))).toMatchObject({ ok: true, value: BEFORE_LAST, cutShort: true });
    });

    it('reports a cut anywhere else instead of reading half a part', () => {
        const inBattles = FILE.slice(0, FILE.indexOf('3000'));
        expect(readExportText(inBattles)).toEqual({ ok: false, problem: { kind: 'cut', chars: inBattles.length } });
        // Cut inside the last field's name: can't tell which field it is.
        expect(readExportText(FILE.slice(0, FILE.indexOf('"WrappedStats"') + 5))).toMatchObject({ ok: false, problem: { kind: 'cut' } });
        expect(readExportText('[{"A": 1}, {"B":')).toMatchObject({ ok: false, problem: { kind: 'cut' } });
    });

    it('skips padding and text after the data', () => {
        expect(readExportText(FILE + '\0\0\0')).toMatchObject({ ok: true, value: { Gems: 500 }, repaired: [], cutShort: false });
        expect(readExportText(FILE + '  "Gems": 12\n}')).toMatchObject({
            ok: true, value: { Gems: 500 }, repaired: ['skipped text after the end of the data'],
        });
    });

    it('reads NaN and Infinity as empty numbers, but not inside text', () => {
        const r = readExportText('{"A": NaN, "B": [1, Infinity, -Infinity], "Name": "NaN Infinity", "C": 2}');
        expect(r).toEqual({
            ok: true,
            value: { A: null, B: [1, null, null], Name: 'NaN Infinity', C: 2 },
            repaired: ['left out 3 numbers written as NaN or Infinity'],
            cutShort: false,
        });
    });

    it('passes on the browser message for anything else', () => {
        const r = readExportText('{"A": 1,, "B": 2}');
        expect(r.ok).toBe(false);
        if (!r.ok) {
            expect(r.problem.kind).toBe('invalid');
            expect(exportTextProblem(r.problem)).toMatch(/^Import failed — that file isn’t valid JSON \(.+\)/);
        }
    });

    it('tells a player what to do', () => {
        expect(exportTextProblem({ kind: 'cut', chars: 300 * 1024 })).toMatch(/stops partway.*\(300 KB\).*Unplug the phone, plug it back in/s);
        expect(exportTextProblem({ kind: 'cut', chars: 1 }, 'link')).toMatch(/still have been writing it/);
        expect(repairNote([])).toBeUndefined();
        expect(repairNote(['a', 'b'])).toBe('Fixed in this file: a; b.');
    });
});
