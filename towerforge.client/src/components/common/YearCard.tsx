// ============================================================
//  TowerForge Companion — Your year (Profile, around New Year)
//  From December 1 to January 15 Profile brings up the year in the
//  game's recap (Career → Year in Review) with its share picture; the
//  rest of the year it stays in Career. In January it's the year that
//  just ended, and data from before New Year asks for one more import,
//  since the game's recap only counts up to the export.
//  Shares This week's look: home-week in tabs.css.
// ============================================================

import type { MouseEvent } from 'react';
import { useGameStore } from '../../store/useGameStore';
import { TAB_PATHS } from '../../routes';
import { recapSeason, yearHighlights, yearUnfinished } from '../../engine/career';
import { formatGameNumber } from '../../engine/gameNumbers';
import { GAME_LEAGUES } from '../../constants/gameExportMaps';
import { useShareYear } from '../share/useSharePicture';
import { askImport } from '../../importNav';
import type { TabName } from '../../types/gameTypes';

const big = (v: number) => (v >= 1e6 ? formatGameNumber(v) : Math.round(v).toLocaleString());

export default function YearCard({ now, open }: { now: number; open: (tab: TabName) => (e: MouseEvent) => void }) {
    const years = useGameStore(s => s.career?.years);
    const records = useGameStore(s => s.tourneyRecords);
    const importedAt = useGameStore(s => s.incomeLog.at(-1)?.t);
    const { shareYear, offscreen } = useShareYear('profile');

    const season = recapSeason(now);
    const year = years?.find(y => y.Year === season);
    if (!year) return null;
    const y = yearHighlights(year, records);
    if (y.waves <= 0) return null;
    const league = y.tournaments > 0 ? GAME_LEAGUES[y.bestLeague] : undefined;
    const tiles: [string, string][] = [
        ['Waves cleared', big(y.waves)],
        ['Enemies destroyed', big(y.enemies)],
        ['Tournaments', big(y.tournaments)],
        ...(league ? [['Best league', league] as [string, string]] : [['Battles', big(y.battles)] as [string, string]]),
    ];
    // The year is over, but the data stops before its end.
    const missingTheEnd = !yearUnfinished(y.year, now) && importedAt !== undefined && yearUnfinished(y.year, importedAt);

    return (
        <section className="home-week home-year" aria-labelledby="home-year-title">
            <h3 id="home-year-title" className="home-week-title">Your {y.year} in The Tower</h3>
            <div className="home-week-tiles">
                {tiles.map(([label, value]) => (
                    <div key={label} className="stat-pill">
                        <span className="stat-pill-label">{label}</span>
                        <span className="stat-pill-val">{value}</span>
                    </div>
                ))}
            </div>
            {missingTheEnd && (
                <p className="home-year-note">Your last import was before New Year. Import again for the whole year.</p>
            )}
            <div className="home-week-remind">
                <button type="button" className="home-now-link home-now-btn" onClick={() => shareYear(year)}>📸 Share my {y.year}</button>
                {missingTheEnd && <button type="button" className="home-now-link home-now-btn" onClick={askImport}>⬆ Import again</button>}
                <a className="home-now-link" href={TAB_PATHS.career} onClick={open('career')}>More in Career</a>
            </div>
            {offscreen}
        </section>
    );
}
