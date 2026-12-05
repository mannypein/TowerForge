// ============================================================
//  TowerForge Companion — Reading an export file's text
//  JSON.parse, and when that fails, why, in words a player can act on.
//  A player's tool_export.json copied off an Android phone over USB "isn't
//  valid JSON" though it looked fine in an editor (Discord, 2026-12-05): it
//  stopped mid-number about 90 lines before the end, inside WrappedStats,
//  with none of the closing brackets. Windows copies a phone's file at the
//  size the phone gave when its folder was listed (MTP), so an export the
//  game rewrote while the phone was plugged in comes out cut at the old
//  size. The game's own exports end whole (the owner's three, 2026-10-14 to
//  11-20, all end "}\n  ]\n}").
//
//  Repaired: a byte-order mark; padding or text after the data's last
//  brace; bare NaN / Infinity (some JSON writers put them out and JSON
//  doesn't allow them — an assumption, no export has shown one); and a file
//  cut inside its last field, WrappedStats (last in builds 1253–1286; only
//  Year in Review reads it, and the store keeps the years already imported
//  when it's missing): that field is left out and the rest is read. A cut
//  anywhere else is reported, not read: half a part could pass for real
//  numbers. Pure functions — no store imports.
// ============================================================

export type ExportTextProblem =
    | { kind: 'empty' }
    | { kind: 'cut'; chars: number }                  // the data stops before it closes
    | { kind: 'invalid'; message: string };           // the browser's JSON.parse message

export type ExportTextResult =
    | { ok: true; value: unknown; repaired: string[]; cutShort: boolean }
    | { ok: false; problem: ExportTextProblem };

// The export's last field: a file cut inside it is whole up to there.
const LAST_FIELD = /^WrappedStats(_v\d+)?$/;

interface Scan {
    end: number;                     // index after the top-level value's last bracket, -1 if it never closes
    opened: '{' | '[' | null;        // the top-level value's opening bracket
    members: number[];               // the commas between the top-level object's fields
    nonFinite: [number, number][];   // [start, length] of bare NaN / Infinity / -Infinity
}

// Walks the text outside strings, tracking brackets, so a file that stops
// partway and one with text after its end can be told apart.
function scan(text: string): Scan {
    const members: number[] = [];
    const nonFinite: [number, number][] = [];
    let depth = 0, inString = false, escaped = false;
    let opened: Scan['opened'] = null;
    for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (inString) {
            if (escaped) escaped = false;
            else if (ch === '\\') escaped = true;
            else if (ch === '"') inString = false;
            continue;
        }
        if (ch === '"') inString = true;
        else if (ch === '{' || ch === '[') {
            opened ??= ch;
            depth++;
        } else if (ch === '}' || ch === ']') {
            depth--;
            if (opened && depth === 0) return { end: i + 1, opened, members, nonFinite };
        } else if (ch === ',' && depth === 1) members.push(i);
        else if (ch === 'N' && text.startsWith('NaN', i)) {
            nonFinite.push([i, 3]);
            i += 2;
        } else if (ch === 'I' && text.startsWith('Infinity', i)) {
            const start = text[i - 1] === '-' ? i - 1 : i;
            nonFinite.push([start, i + 8 - start]);
            i += 7;
        }
    }
    return { end: -1, opened, members, nonFinite };
}

const blank = (s: string) => s.replace(/[\s\0]/g, '') === '';

// The name of the top-level field after the comma at `comma`, if it's whole.
function fieldAfter(text: string, comma: number): string | undefined {
    const key = /\s*"([^"\\]*)"\s*:/y;
    key.lastIndex = comma + 1;
    return key.exec(text)?.[1];
}

export function readExportText(text: string): ExportTextResult {
    const clean = text.replace(/^\uFEFF/, '');
    try {
        return { ok: true, value: JSON.parse(clean), repaired: [], cutShort: false };
    } catch {
        // Worked out below.
    }
    if (blank(clean)) return { ok: false, problem: { kind: 'empty' } };

    const s = scan(clean);
    const cut: ExportTextResult = { ok: false, problem: { kind: 'cut', chars: clean.length } };
    const repaired: string[] = [];
    let keep = clean.length, close = '', cutShort = false;
    if (s.opened && s.end === -1) {
        const last = s.members[s.members.length - 1];
        const field = last === undefined ? undefined : fieldAfter(clean, last);
        if (s.opened !== '{' || !field || !LAST_FIELD.test(field)) return cut;
        keep = last;
        close = '\n}';
        cutShort = true;
    } else if (s.end > 0 && s.end < clean.length) {
        if (!blank(clean.slice(s.end))) repaired.push('skipped text after the end of the data');
        keep = s.end;
    }

    let body = clean.slice(0, keep);
    const nonFinite = s.nonFinite.filter(([start]) => start < keep);
    for (const [start, length] of [...nonFinite].reverse()) body = body.slice(0, start) + 'null' + body.slice(start + length);
    if (nonFinite.length > 0) repaired.push(`left out ${nonFinite.length} number${nonFinite.length === 1 ? '' : 's'} written as NaN or Infinity`);
    try {
        return { ok: true, value: JSON.parse(body + close), repaired, cutShort };
    } catch (e) {
        if (cutShort) return cut;
        return { ok: false, problem: { kind: 'invalid', message: e instanceof Error ? e.message.slice(0, 160) : String(e) } };
    }
}

// The line an import message adds for what was repaired, if anything.
export function repairNote(repaired: string[]): string | undefined {
    return repaired.length ? `Fixed in this file: ${repaired.join('; ')}.` : undefined;
}

// What a player reads when the export can't be imported: a file they chose,
// or one TowerForge Link read off the device.
export function exportTextProblem(p: ExportTextProblem, via: 'file' | 'link' = 'file'): string {
    if (via === 'link') {
        switch (p.kind) {
            case 'empty': return 'The export file is empty. Export your data again in the game, then try again.';
            case 'cut': return 'The export file stops partway — the game may still have been writing it. Wait a few seconds, then try again.';
            case 'invalid': return 'The export file didn’t read as game data. Export your data again in the game, then try again.';
        }
    }
    switch (p.kind) {
        case 'empty':
            return 'Import failed — the file is empty. Export again in the game, then copy tool_export.json again.';
        case 'cut':
            return `Import failed — the file stops partway: it ends before the game’s data does (${Math.max(1, Math.round(p.chars / 1024))} KB). `
                + 'A copy from a phone over USB comes out cut short when the game wrote the export after the phone was plugged in: Windows copies it at its old size.\n\n'
                + 'Unplug the phone, plug it back in and copy tool_export.json again — or use TowerForge Link, which reads it straight from the phone.';
        case 'invalid':
            return `Import failed — that file isn’t valid JSON (${p.message}).\n\nExport again in the game and copy the new file; if you edited it, start from a fresh export.`;
    }
}
