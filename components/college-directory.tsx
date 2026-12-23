'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {collegePhotos} from '@/lib/college-photos';
import {cutoffCourses,cutoffYears} from '@/lib/college-cutoff-history';
import categories from '@/lib/keam-categories.json';
import { parseJourneyRank } from '@/lib/admission-journey';
import { collegeRoundCutoffs, emptyRoundCutoffs } from '@/lib/directory-cutoffs';
import type { College } from '@/lib/colleges';

function Icon({ kind }: { kind: 'search' | 'pin' | 'book' | 'save' | 'external' }) {
  const paths = {
    search: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 4 4" /></>,
    pin: <><path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z" /><circle cx="12" cy="10" r="2" /></>,
    book: <><path d="M12 5v15M12 5C8 2 3 4 3 4v15s5-2 9 1c4-3 9-1 9-1V4s-5-2-9 1Z" /></>,
    save: <path d="M6 3h12v18l-6-4-6 4V3Z" />,
    external: <><path d="M14 3h7v7M21 3l-10 10M10 3H3v18h18v-7" /></>,
  };
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[kind]}</svg>;
}

export default function CollegeDirectory({ colleges, saved, toggle, onView, interest, onClearInterest, admissionFilters }: {
  admissionFilters?: {course:number;rank:string;category:string}|null;
  colleges: College[]; saved: string[]; toggle: (id: string) => void; onView: (id: string) => void;
  interest?: { area: string; courses: string[] } | null; onClearInterest?: () => void;
}) {
  const resultsRef = useRef<HTMLDivElement>(null);
  const [course,setCourse] = useState(admissionFilters ? String(admissionFilters.course) : '');
  const [rank,setRank] = useState(admissionFilters?.rank ?? '');
  const [cutoffYear,setCutoffYear]=useState(admissionFilters?2025:2026);
  const [category,setCategory] = useState(admissionFilters?.category ?? 'SM');
  const parsedRank = rank ? parseJourneyRank(rank) : null;
  const rankInvalid = rank !== '' && parsedRank === null;
  const matches = course !== '';
  const cutoffsByCollege = useMemo(() => collegeRoundCutoffs(course === '' ? -1 : Number(course),category,parsedRank,cutoffYear), [course,category,parsedRank,cutoffYear]);
  const closingRank = (college: College) => cutoffsByCollege.get(college.cee_code ?? '')?.highestRank ?? Infinity;
  const isEligible = (college: College) => matches && parsedRank !== null && Number.isFinite(closingRank(college)) && parsedRank <= closingRank(college);
  const [query, setQuery] = useState('');
  const [districts, setDistricts] = useState<string[]>([]);
  const [types, setTypes] = useState<string[]>([]);
  const [autonomous, setAutonomous] = useState(false);
  const [sort, setSort] = useState('default');
  const previousSort = useRef(sort);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const districtOptions = [...new Set(colleges.map(c => c.district))].sort();
  const typeOptions = [...new Set(colleges.map(c => c.type))].sort();
  const flip = (values: string[], value: string) => values.includes(value) ? values.filter(v => v !== value) : [...values, value];
  const filtered = colleges.filter(c => `${c.name} ${c.short} ${c.district}`.toLowerCase().includes(query.trim().toLowerCase()) && (!districts.length || districts.includes(c.district)) && (!types.length || types.includes(c.type)) && (!autonomous || c.autonomous === true));
  filtered.sort((a, b) => {
    // Keep unpublished cutoffs last without overriding the student's chosen order.
    if (matches) {
      const publishedFirst = Number(Number.isFinite(closingRank(b))) - Number(Number.isFinite(closingRank(a)));
      if (publishedFirst) return publishedFirst;
    }
    if (sort === 'name') return a.name.localeCompare(b.name);
    if (sort === 'courses') return (b.btech_course_count ?? -1) - (a.btech_course_count ?? -1) || a.name.localeCompare(b.name);
    return matches ? closingRank(a) - closingRank(b) || a.name.localeCompare(b.name) : 0;
  });
  const firstEligibleId = filtered.find(isEligible)?.id;
  const eligibleCount = filtered.filter(isEligible).length;
  const visibleCollegeIds = filtered.map(college => college.id).join(',');
  useEffect(() => {
    const sorting = previousSort.current !== sort;
    previousSort.current = sort;
    if (sorting) return;
    if (!firstEligibleId || !parsedRank || course === '') return;
    // Wait until the student pauses typing before moving the results into view.
    const timer = window.setTimeout(() => {
      const first = resultsRef.current?.querySelector<HTMLElement>('[data-eligible="true"]');
      first?.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    }, 900);
    return () => window.clearTimeout(timer);
  }, [course, category, parsedRank, firstEligibleId, visibleCollegeIds, sort]);
  const activeCount = districts.length + types.length + Number(autonomous) + Number(course !== '') + Number(rank !== '');
  const reset = () => { setCourse('');setRank('');setCategory('SM'); setQuery(''); setDistricts([]); setTypes([]); setAutonomous(false); setSort('default'); };

  return <section id="colleges" className="college-directory" aria-labelledby="directory-heading">
    <aside className="directory-sidebar" aria-label="College filters">
      <button className="directory-filter-toggle" aria-expanded={filtersOpen} aria-controls="directory-filter-fields" onClick={() => setFiltersOpen(!filtersOpen)}>Filters {activeCount > 0 && `(${activeCount})`} <span aria-hidden="true">{filtersOpen ? '−' : '+'}</span></button>
      <div id="directory-filter-fields" className={filtersOpen ? 'directory-filter-fields is-open' : 'directory-filter-fields'}>
        <div className="directory-filter-heading"><h3>Filters</h3><button onClick={reset}>Reset all</button></div>
        <fieldset><legend>Course and KEAM rank</legend><label htmlFor="directory-cutoff-year">Cutoff year</label><select id="directory-cutoff-year" value={cutoffYear} onChange={e=>setCutoffYear(Number(e.target.value))}>{cutoffYears.map(year=><option key={year} value={year}>{year}</option>)}</select><label htmlFor="directory-course">Preferred course</label><select id="directory-course" value={course} onChange={e=>setCourse(e.target.value)}><option value="">All courses</option>{cutoffCourses.map((name,index)=><option key={index} value={index}>{name}</option>)}</select><label htmlFor="directory-rank">Overall engineering rank</label><input id="directory-rank" type="text" inputMode="numeric" value={rank} onChange={e=>setRank(e.target.value)} placeholder="Enter rank" aria-invalid={rankInvalid}/>{rankInvalid&&<p role="alert">Enter a whole-number rank from 1 to 10,00,000.</p>}<label htmlFor="directory-category">Allotment category</label><select id="directory-category" value={category} onChange={e=>setCategory(e.target.value)}>{categories.categories.map(item=><option key={item.code} value={item.code}>{item.code} - {item.name}</option>)}</select></fieldset>
        <fieldset><legend>District</legend>{districtOptions.map(d => <label key={d}><input type="checkbox" checked={districts.includes(d)} onChange={() => setDistricts(flip(districts, d))} /><span>{d}</span><small>{colleges.filter(c => c.district === d).length}</small></label>)}</fieldset>
        <fieldset><legend>College ownership</legend>{typeOptions.map(t => <label key={t}><input type="checkbox" checked={types.includes(t)} onChange={() => setTypes(flip(types, t))} /><span>{t}</span><small>{colleges.filter(c => c.type === t).length}</small></label>)}</fieldset>
        <fieldset><legend>Academic status</legend><label><input type="checkbox" checked={autonomous} onChange={e => setAutonomous(e.target.checked)} /><span>Autonomous</span></label></fieldset>
      </div>
    </aside>
    <div className="directory-main">
      <h2 id="directory-heading">Explore colleges</h2><p className="directory-intro">Search by college name or location.</p>
      {course !== '' && <div className="directory-interest" role="status"><strong>{cutoffCourses[Number(course)]}</strong><p>{parsedRank ? `Overall rank ${parsedRank.toLocaleString('en-IN')} | ${category} | ${cutoffYear} cutoffs` : `${category} | ${cutoffYear} cutoffs`}</p><button className="text-button" onClick={()=>{setCourse('');setRank('');}}>Clear course and rank</button></div>}
      {interest && <div className="directory-interest" role="status"><div><strong>Explore with {interest.area.toLowerCase()} in mind</strong><button className="text-button" onClick={onClearInterest} aria-label="Clear interest guidance">Clear ×</button></div><p>B.Tech courses from your check: {interest.courses.join(', ')}. Compare syllabuses, facilities and costs as you browse.</p>{interest.area !== 'People & communication' && colleges.some(college => college.id === 'geck') && <Link href="/colleges/geck#courses">Explore GEC Kozhikode’s engineering course list ↗</Link>}<small>Showing the full directory. These are exploration prompts, not aptitude matches or confirmed course availability at every college.</small></div>}
      <label className="directory-search"><Icon kind="search" /><input aria-label="Search colleges by name or location" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search college name or location" type="search" /></label>
      <div className="directory-toolbar"><p role="status">{filtered.length} {filtered.length === 1 ? 'college' : 'colleges'} found</p><label>Sort by <select value={sort} onChange={e => setSort(e.target.value)}><option value="default">{matches ? 'Cutoff rank: low to high' : 'Directory order'}</option><option value="name">College name: A–Z</option><option value="courses">B.Tech courses: most first</option></select></label></div>
      {matches && parsedRank !== null && <p className="directory-match-summary" role="status">{eligibleCount ? `${eligibleCount} ${eligibleCount === 1 ? 'college matches' : 'colleges match'} your rank; look for the green cards.` : 'No listed round cutoffs match this rank with your current filters.'} Deeper green means a larger relative margin inside the highest listed cutoff, not a measured admission probability. Historical cutoff matches do not guarantee admission.</p>}
      {activeCount > 0 && <div className="directory-chips">{districts.map(d => <button key={d} aria-label={`Remove ${d} filter`} onClick={() => setDistricts(flip(districts, d))}>{d} <span aria-hidden="true">×</span></button>)}{types.map(t => <button key={t} aria-label={`Remove ${t} filter`} onClick={() => setTypes(flip(types, t))}>{t} <span aria-hidden="true">×</span></button>)}{autonomous && <button aria-label="Remove autonomous filter" onClick={() => setAutonomous(false)}>Autonomous <span aria-hidden="true">×</span></button>}</div>}
      <div className="directory-grid" ref={resultsRef}>{filtered.map(c => {
        const selectedPhoto = c.image_url ? undefined : collegePhotos(c.id)[0];
        const photo = c.image_url || selectedPhoto?.thumbnail || selectedPhoto?.src || (c.id === 'geck' ? '/assets/geck-campus.jpeg' : c.id === 'cet' ? '/assets/cet/campus-panorama.jpg' : null);
        const cutoff = cutoffsByCollege.get(c.cee_code ?? '');
        const roundCutoffs = cutoff?.rounds ?? emptyRoundCutoffs(cutoffYear);
        const eligible = isEligible(c);
        const rankMargin = eligible ? closingRank(c) - parsedRank! : 0;
        const greenIntensity = eligible ? Math.min(1, Math.max(0, rankMargin / closingRank(c))) : 0;
        const eligibleStyle = eligible ? {
          backgroundColor: `rgb(${Math.round(220 - 86 * greenIntensity)}, ${Math.round(252 - 13 * greenIntensity)}, ${Math.round(231 - 59 * greenIntensity)})`,
          borderColor: `rgb(${Math.round(37 - 15 * greenIntensity)}, ${Math.round(131 - 30 * greenIntensity)}, ${Math.round(75 - 23 * greenIntensity)})`,
        } : undefined;
        return <article className={`directory-card${eligible ? ' directory-card-eligible' : ''}`} style={eligibleStyle} data-eligible={eligible} key={c.id}>
          {eligible && <span className="directory-eligible-tick" role="img" aria-label="Your rank is within the historical cutoff" title="Your rank is within the historical cutoff"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12 4 4L19 6" /></svg></span>}
          <div className="directory-card-photo" style={{ backgroundColor: c.color }}>{photo ? <>{photo.startsWith('/')?<Image src={photo} alt={selectedPhoto?.caption||`${c.name} campus`} fill sizes="(max-width: 480px) 100vw, (max-width: 900px) 50vw, 33vw" loading="lazy"/>:<img src={photo} alt={`${c.name} campus`} width="640" height="366" loading="lazy"/>}</> : <div className="directory-photo-placeholder"><span>{c.short}</span><small>Campus photo coming soon</small></div>}</div>
          <div className="directory-card-body"><h3>{c.name}</h3><p className="directory-location"><Icon kind="pin" />{c.district}, Kerala</p>
            {eligible && <p className="directory-rank-margin">{rankMargin === 0 ? 'At the historical closing rank' : `${rankMargin.toLocaleString('en-IN')} ranks inside the highest listed cutoff`}</p>}
            <div className="directory-badges"><span>{c.type}</span>{c.autonomous === true && <span>Autonomous</span>}</div>
            <p className="directory-courses"><Icon kind="book" />{c.btech_course_count != null ? `${c.btech_course_count} B.Tech ${c.btech_course_count === 1 ? 'course' : 'courses'}` : 'B.Tech courses: details coming soon'}</p>
            {matches && <div className="directory-round-cutoffs">
              <h4>{cutoffCourses[Number(course)]}</h4><p className="directory-round-label">{cutoffYear} closing ranks · {category}</p>
              <div className="directory-round-grid">{roundCutoffs.map(round => <div key={round.id} className="directory-round" data-match={round.withinCutoff}>
                <div className="directory-round-heading"><span>{round.label}</span>{round.rank !== null && round.source && <a href={`${round.source}${round.page ? `#page=${round.page}` : ''}`} target="_blank" rel="noopener noreferrer" aria-label={`View ${round.label} ${category} cutoff source for ${c.name}`} title={round.derived ? 'Calculated from the official final allotment list' : 'Official CEE last-rank table'}>↗</a>}</div>
                <strong>{round.rank?.toLocaleString('en-IN') ?? '—'}</strong>
                <span className="directory-round-status">{round.rank === null ? round.id === 'spot'||round.id==='phase3'&&cutoffYear!==2025 ? 'Not verified' : 'No rank listed' : parsedRank === null ? 'Enter rank to compare' : round.withinCutoff ? <><span aria-hidden="true">✓</span> Within cutoff</> : 'Above cutoff'}</span>
              </div>)}</div>
              {cutoffYear===2025&&<p className="directory-round-note">Phase 3 is calculated from the final CEE allotment list. College-level spot cutoffs are not yet verified.</p>}
            </div>}
            <div className="directory-card-actions"><button className="directory-save" aria-label={`${saved.includes(c.id) ? 'Unsave' : 'Save'} ${c.name}`} aria-pressed={saved.includes(c.id)} onClick={() => toggle(c.id)}><Icon kind="save" />{saved.includes(c.id) ? 'Saved' : 'Save'}</button><Link className="directory-view" href={`/colleges/${encodeURIComponent(c.id)}`}>View college</Link></div>
            <a className="directory-map" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${c.name}, ${c.district}, Kerala`)}`} target="_blank" rel="noopener noreferrer"><Icon kind="external" />View on maps<span className="sr-only"> (opens in a new tab)</span></a>
          </div>
        </article>;
      })}</div>
      {!filtered.length && <div className="directory-empty"><h3>No colleges match your search</h3><p>Try another name or location, or clear your filters.</p><button className="outline" onClick={reset}>Clear search and filters</button></div>}
    </div>
  </section>;
}
