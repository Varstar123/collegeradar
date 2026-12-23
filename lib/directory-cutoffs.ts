import {publishedCutoffRounds} from './college-cutoff-history';
import roundData from './directory-round-cutoffs.json';
import phaseTwo from './onboarding-cutoffs.json';
import catalogue from './onboarding-catalogue.json';
import type { ClosingRankRow } from './admission-journey';

export type CutoffRound = 'phase1' | 'phase2' | 'phase3' | 'spot';
type RoundRow = Omit<ClosingRankRow, 'page'> & { page?: number; pages?: Partial<Record<string, number>> };
export type RoundCutoff = {
  id: CutoffRound; label: string; rank: number | null; withinCutoff: boolean;
  source: string | null; page: number | null; derived: boolean;
};
export type CollegeRoundCutoffs = { rounds: RoundCutoff[]; highestRank: number | null };

const rounds: { id: CutoffRound; label: string; rows: RoundRow[]; source: string | null; derived: boolean }[] = [
  { id: 'phase1', label: 'Phase 1', rows: roundData.phase1, source: roundData.sources.phase1.url, derived: false },
  { id: 'phase2', label: 'Phase 2', rows: phaseTwo, source: catalogue.source, derived: false },
  { id: 'phase3', label: 'Phase 3', rows: roundData.phase3, source: roundData.sources.phase3.url, derived: true },
  { id: 'spot', label: 'College spot', rows: roundData.spot, source: null, derived: false },
];

export function collegeRoundCutoffs(course: number, category: string, studentRank: number | null,year=2025): Map<string, CollegeRoundCutoffs> {
  const selectedRounds=year===2025?rounds:[...publishedCutoffRounds(year),{id:'phase3' as const,label:'Phase 3',rows:[] as RoundRow[],source:null,derived:false},{id:'spot' as const,label:'College spot',rows:[] as RoundRow[],source:null,derived:false}];
  const byRound = selectedRounds.map(round => new Map(round.rows.filter(row => row.course === course).map(row => [row.college, row])));
  const collegeCodes = new Set(byRound.flatMap(map => [...map.keys()]));
  return new Map([...collegeCodes].map(college => {
    const values = selectedRounds.map((round, index): RoundCutoff => {
      const row = byRound[index].get(college);
      const value = row?.ranks[category];
      const rank = typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null;
      return { id: round.id, label: round.label, rank, withinCutoff: studentRank !== null && studentRank > 0 && rank !== null && studentRank <= rank, source: round.source, page: row?.pages?.[category] ?? row?.page ?? null, derived: round.derived };
    });
    const ranks = values.flatMap(value => value.rank === null ? [] : [value.rank]);
    return [college, { rounds: values, highestRank: ranks.length ? Math.max(...ranks) : null }];
  }));
}

export function emptyRoundCutoffs(year=2025): RoundCutoff[] {
  const sources=new Map(publishedCutoffRounds(year).map(round=>[round.id,round.source]));
  return rounds.map(round => ({ id: round.id, label: round.label, rank: null, withinCutoff: false, source: year===2025?round.source:(round.id==='phase1'||round.id==='phase2'?sources.get(round.id)??null:null), page: null, derived: year===2025&&round.derived }));
}
