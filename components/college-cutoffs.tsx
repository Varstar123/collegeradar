'use client';
import {collegeCutoffHistory} from '@/lib/college-cutoff-history';
import {useMemo,useState} from 'react';
import {categories,categoryLabels,cutoffBranches,cutoffRounds,type CutoffCategory,type CutoffPhase} from '@/lib/geck-admissions';
import s from './college-profile.module.css';
import type {CollegeCutoffData} from '@/lib/college-profile-types';
import Heading from './college-section-heading';

const geckData:CollegeCutoffData={collegeName:'GEC Kozhikode',collegeCode:'KKE',branches:cutoffBranches,rounds:cutoffRounds};
export default function CollegeCutoffs({embedded=false,data=geckData,collegeCode,collegeName}:{embedded?:boolean;data?:CollegeCutoffData;collegeCode?:string;collegeName?:string}){
 const resolved=useMemo(()=>collegeCutoffHistory(collegeCode??data.collegeCode,collegeName??data.collegeName),[collegeCode,collegeName,data]);
 const {branches,rounds}=resolved;
 const name=resolved.collegeName,code=resolved.collegeCode;
 const [year,setYear]=useState(()=>Math.max(2024,...rounds.map(round=>round.year))),[phase,setPhase]=useState<CutoffPhase>(2),[category,setCategory]=useState<CutoffCategory>('SM');
 const phaseLabel=phase==='spot'?'Spot allotment':`Phase ${phase}`;
 const round=rounds.find(item=>item.year===year&&item.phase===phase);
 return <section id="cutoffs" className={embedded?s.subsection:s.section}>
  <Heading icon="cutoffs" title="KEAM CUTOFFS" description={`${name} / CEE code ${code} / KEAM engineering ranks`} compact={embedded}/>
  <div className={s.cutoffFilters}>
   <label>Admission year<select value={year} onChange={e=>{const next=Number(e.target.value);setYear(next);if(phase!=='spot'&&!rounds.some(item=>item.year===next&&item.phase===phase))setPhase(2);}}>{[2026,2025,2024].map(value=><option key={value}>{value}</option>)}</select></label>
   <label>Allotment phase<select value={phase} onChange={e=>setPhase(e.target.value==='spot'?'spot':Number(e.target.value))}>{[1,2,3].map(value=><option key={value} value={value}>Phase {value}{rounds.some(item=>item.year===year&&item.phase===value)?'':' (Data not found)'}</option>)}<option value="spot">Spot allotment (Data not found)</option></select></label>
   <label>Reservation category<select value={category} onChange={e=>setCategory(e.target.value as CutoffCategory)}>{categories.map(value=><option key={value} value={value}>{value} — {categoryLabels[value]}</option>)}</select></label>
  </div>
  <div className={s.tableWrap} role="region" aria-label="KEAM cutoff table" tabIndex={0}><table><thead><tr><th scope="col">B.Tech branch</th><th scope="col">Closing rank</th></tr></thead><tbody>{Object.entries(branches).map(([code,name])=><tr key={code}><th scope="row">{name}</th><td>{round?.rows[code]?.[round.columns.indexOf(category)]?.toLocaleString('en-IN')??'Data not found'}</td></tr>)}</tbody></table></div>
  {round?<a className={s.source} href={round.source} target="_blank" rel="noopener noreferrer">{round.sourceLabel??`Government published / CEE ${year} ${phaseLabel} PDF`}</a>:<a className={s.source} href={`https://www.cee.kerala.gov.in/keam${year}/last_rank`} target="_blank" rel="noopener noreferrer">Check CEE’s {year} last-rank archive</a>}
 </section>;
}
