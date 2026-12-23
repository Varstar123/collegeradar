import type {College} from '@/lib/colleges';
import {collegeCutoffHistory} from '@/lib/college-cutoff-history';
import CollegeCutoffs from './college-cutoffs';
import Heading from './college-section-heading';
import s from './college-profile.module.css';

export function DirectoryAdmissions({college}:{college:College}){
 const history=college.cee_code?collegeCutoffHistory(college.cee_code,college.name):null;
 return <section id="admissions" className={s.section}>
  <Heading icon="admissions" title="ADMISSIONS & PROGRAMMES" description="Explore published admission ranks. Current programme details are being researched."/>
  {history&&Object.keys(history.branches).length>0?<CollegeCutoffs embedded collegeCode={college.cee_code} collegeName={college.name}/>:<div className={s.dataGap}><strong>Cutoff records not available yet</strong><p>No matching historical ranks are available in our sourced dataset. This does not establish whether the college participates in counselling.</p></div>}
  <details id="courses" className={s.admissionDetails}><summary>B.Tech programmes</summary><div className={s.disclosureBody}>
   {history&&Object.keys(history.branches).length>0?<><p className={s.note}>Branches appearing in historical CEE cutoff records. These do not confirm current availability, intake or approval.</p><ul className={s.courses}>{Object.entries(history.branches).map(([code,name])=><li key={code}><div><h3>{name}</h3><span>Historical CEE listing · Confirm current intake with the college</span></div></li>)}</ul></>:<p className={s.note}>A sourced programme list has not been added yet.</p>}
  </div></details>
  <details className={s.admissionDetails}><summary>NBA accreditation</summary><div className={s.disclosureBody}><p className={s.note}>Programme-specific accreditation and validity dates have not been verified for this profile. Missing information does not mean a programme is unaccredited.</p></div></details>
 </section>;
}

export function DirectoryResearchGap({section}:{section:'fees'|'placements'|'recruiters'}){
 const content={
  fees:{title:'FEES & QUOTAS',description:'Understand the full cost before choosing.',heading:'Verified fee details are not available yet',body:'Tuition, admission charges, hostel, mess and quota-specific fees are being researched. Ask for a current written fee schedule, including additional charges and concessions.'},
  placements:{title:'PLACEMENTS',description:'Outcomes need reporting years, clear definitions and sources.',heading:'Sourced placement outcomes are not available yet',body:'Graduate counts, students placed, median salary and higher-study outcomes have not been verified for this profile. No placement figures have been estimated.'},
  recruiters:{title:'RECRUITERS',description:'Recruiter names will appear with supporting college sources.',heading:'Recruiter information is awaiting verification',body:'Company names and logos will be added after checking published evidence and reporting periods. No hiring relationships are inferred.'},
 }[section];
 return <section id={section} className={s.section}><Heading icon={section} title={content.title} description={content.description}/><div className={s.dataGap}><strong>{content.heading}</strong><p>{content.body}</p></div></section>;
}

export function DirectorySources({college}:{college:College}){
 return <section id="verification" className={s.section}><Heading icon="sources" title="SOURCES & RESEARCH" description="Know what is published and what still needs checking."/><p className={s.note}>This profile starts with the existing college directory. Historical ranks retain their year, phase and source in the cutoff table. Photos, current programmes, accreditation, fees and outcomes require further research; this is not a completed college assessment.</p><div className={s.sourceLinks}><a className={s.source} href={college.url} target="_blank" rel="noopener noreferrer">Directory reference ↗</a></div></section>;
}
