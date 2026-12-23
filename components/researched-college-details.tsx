import type {College} from '@/lib/colleges';
import type {ResearchedCollege,ResearchSection} from '@/lib/researched-colleges';
import CollegeCutoffs from './college-cutoffs';
import Heading,{CollegeSectionSymbol} from './college-section-heading';
import s from './college-profile.module.css';

function Evidence({research,ids}:{research:ResearchedCollege;ids:string[]}){
 return <div className={s.sourceLinks}>{ids.map(id=>{
  const source=research.sources.find(source=>source.id===id);
  if(!source)return null;
  return <span className={s.sourceGroup} key={id}><a className={s.source} href={source.url} target="_blank" rel="noopener noreferrer">{source.title} ↗</a><small className={s.sourceStamp}>{source.publisher} · {source.period}{source.locator?` · ${source.locator}`:''}{source.access==='indexed excerpt'?' · Indexed excerpt; full page unavailable':''}</small></span>;
 })}</div>;
}
function Findings({research,section,caption}:{research:ResearchedCollege;section:ResearchSection;caption:string}){
 return <><p className={s.note}>{section.summary}</p>{section.rows?.length&&section.columns?<div className={s.tableWrap} role="region" aria-label={caption} tabIndex={0}><table><caption>{caption}</caption><thead><tr>{section.columns.map(column=><th scope="col" key={column}>{column}</th>)}</tr></thead><tbody>{section.rows.map((row,index)=><tr key={index}>{row.map((value,cell)=>cell===0?<th scope="row" key={cell}>{value}</th>:<td key={cell}>{value}</td>)}</tr>)}</tbody></table></div>:null}<div className={s.dataGap}><strong>What to keep in mind</strong><p>{section.note}</p></div><Evidence research={research} ids={section.sources}/></>;
}
export function ResearchedAdmissions({college,research}:{college:College;research:ResearchedCollege}){
 return <section id="admissions" className={s.section}><Heading icon="admissions" title="ADMISSIONS & PROGRAMMES" description="College-published programmes alongside source-backed historical ranks."/>
  {college.cee_code&&<CollegeCutoffs embedded collegeCode={college.cee_code} collegeName={college.name}/>}
  <details id="courses" className={s.admissionDetails} open><summary><CollegeSectionSymbol icon="courses"/><span className={s.accordionTitle}>B.Tech programmes</span><span className={s.disclosureToggle} aria-hidden="true">+</span></summary><div className={s.disclosureBody}><p className={s.note}>{research.programmeNote}</p><ul className={s.courses}>{research.programmes.map(programme=><li key={programme.name}><div><h3>{programme.name}</h3><span>{programme.intake?`${programme.intake} first-year seats · `:''}College-published programme</span></div><a href="#fees" aria-label={`Fee information for ${programme.name}`}>Fees ↗</a></li>)}</ul><Evidence research={research} ids={[research.programmeSource]}/></div></details>
  <details id="accreditation" className={s.admissionDetails}><summary><CollegeSectionSymbol icon="accreditation"/><span className={s.accordionTitle}>Accreditation & approvals</span><span className={s.disclosureToggle} aria-hidden="true">+</span></summary><div className={s.disclosureBody}><Findings research={research} section={research.accreditation} caption="Programme accreditation evidence"/></div></details>
 </section>;
}
export function ResearchedSection({research,section}:{research:ResearchedCollege;section:'fees'|'placements'|'recruiters'}){
 const heading={fees:{title:'FEES & QUOTAS',description:'Published charges, with their admission year and limits.'},placements:{title:'PLACEMENTS',description:'College-reported outcomes, kept separate from offers and placement targets.'},recruiters:{title:'RECRUITERS',description:'Named organizations with the period and nature of the supporting evidence.'}}[section];
 return <section id={section} className={s.section}><Heading icon={section} title={heading.title} description={heading.description}/><Findings research={research} section={research[section]} caption={heading.title==='FEES & QUOTAS'?'Published fee details':heading.title==='PLACEMENTS'?'Published placement evidence':'Recruiter evidence'}/></section>;
}
export function ResearchedSources({research}:{research:ResearchedCollege}){
 return <section id="verification" className={s.section}><Heading icon="sources" title="SOURCES & RESEARCH" description={`Research checked ${research.reviewedOn}. Each claim keeps its source period.`}/><p className={s.note}>College-published information is attributed to the institution; it is not an independent audit. Historical CEE cutoffs retain their own sources. Missing or conflicting information is labelled beside the relevant section.</p><p className={s.note}>Photograph sources and credits appear beneath the gallery. Images retain their source captions and dates where available; archival images do not establish current campus conditions.</p><Evidence research={research} ids={research.sources.map(source=>source.id)}/></section>;
}
