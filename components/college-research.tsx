import Heading,{CollegeSectionSymbol} from './college-section-heading';
import CollegeCutoffs from './college-cutoffs';
import {cutoffBranches,nirfOutcomes,geckAnnualFee,researchSources as sources,checkedOn} from '@/lib/geck-admissions';
import {geckRecruiters,geckSources,geckCourses,geckFees} from '@/lib/geck-profile';
import s from './college-profile.module.css';

const money=(value:number)=>`₹${value.toLocaleString('en-IN')}`;
function Source({href,children}:{href:string;children:React.ReactNode}){
 const host=new URL(href).hostname,kind=host.endsWith('gov.in')||host.endsWith('nirfindia.org')?'Government published':host.endsWith('nbaind.org')?'Accreditation body':'College published',year=href.match(/20\d{2}/)?.[0];
 return <span className={s.sourceGroup}><a className={s.source} href={href} target="_blank" rel="noopener noreferrer">{children}</a><small className={s.sourceStamp}>{kind}{year?` / ${year}`:''}</small></span>;
}

export function CollegeAdmissions(){return <section id="admissions" className={s.section}><Heading icon="admissions" title="ADMISSIONS & PROGRAMMES" description="Explore branches, admission ranks and programme accreditation together."/><CollegeCutoffs embedded/><details id="courses" className={s.admissionDetails}><summary><CollegeSectionSymbol icon="courses"/><span className={s.accordionTitle}>B.TECH PROGRAMMES</span><span className={s.disclosureToggle} aria-hidden="true">+</span></summary><div className={s.disclosureBody}><ul className={s.courses}>{geckCourses.map((course,index)=><li key={course}><span className={s.courseNumber}>{String(index+1).padStart(2,'0')}</span><div><h3>{course}</h3><span>B.Tech · General admission fee information below</span></div><a href="#fees" aria-label={`View fee information for ${course}`}>Fees ↗</a></li>)}</ul><a className={s.source} href="https://www.geckkd.ac.in/ug-prgm.php" target="_blank" rel="noopener noreferrer">Official undergraduate programme list ↗</a></div></details><details id="accreditation" className={s.admissionDetails}><summary><CollegeSectionSymbol icon="accreditation"/><span className={s.accordionTitle}>NBA ACCREDITATION</span><span className={s.disclosureToggle} aria-hidden="true">+</span></summary><div className={s.disclosureBody}>
   <div className={s.dataGap}><strong>Current validity: Data not found</strong><p>The published letters below have ended validity periods as of {checkedOn}. A newer award was not verified; this does not establish that renewal was refused. The NBA registry could not be retrieved during this check.</p></div>
   <div className={s.tableWrap}><table><caption>Historical NBA letters published by GEC Kozhikode</caption><thead><tr><th scope="col">Programme</th><th scope="col">Published validity ended</th><th scope="col">Tier / evidence</th></tr></thead><tbody>{Object.entries(cutoffBranches).map(([code,name])=>{const newer=['AE','CE','CH','ME'].includes(code),ec=code==='EC';return <tr key={code}><th scope="row">{name}</th><td>{newer?'30 June 2026':ec?'30 June 2025':'Data not found'}</td><td>{newer||ec?<Source href={newer?sources.nba2023:sources.nbaEC}>Tier II · {newer?'6 December':'22 February'} 2023 letter</Source>:'Data not found'}</td></tr>;})}</tbody></table></div>
   <p className={s.note}>Washington Accord recognition applies to qualifying NBA Tier I UG programmes. The reviewed GECK letters specify Tier II, so they do not establish Washington Accord coverage. Check the graduation year against the programme’s valid award period.</p>
   <div className={s.sourceLinks}><Source href={sources.registry}>NBA programme registry</Source><Source href={sources.accord}>NBA Washington Accord rules</Source><Source href={sources.nba}>College accreditation documents</Source></div>
  </div></details></section>;}

export function CollegeFees(){return <section id="fees" className={s.section}>
 <Heading icon="fees" title="FEES &amp; QUOTAS" description="Official government-college fee / Academic year 2026-27."/>
 <div className={s.feeRange}><span>CEE-listed annual fee</span><strong>{money(geckAnnualFee)}<small> / year</small></strong><span>B.Tech / Government engineering college</span></div>
 <p className={s.note}>At the current rate, four years would be {money(geckAnnualFee*4)} before additional charges. This is a projection, not a fixed course total. Deposits, university charges, other college funds, hostel and mess are separate; eligible concessions may reduce payment.</p>
 <div className={s.sourceLinks}><Source href={sources.ceeFees}>Official CEE 2026 fee schedule / page 5</Source></div>
 <details className={s.feeDetails}><summary>View official admission charges (2026-27)</summary><p className={s.note}>The admission notice lists {money(6300)} tuition and {money(geckFees.reduce((sum,item)=>sum+item.amount,0))} across all listed charges. These are charges listed at admission, not the annual base fee or a four-year total.</p><div className={s.tableWrap}><table><caption>Admission charges / Notice dated 16 July 2026</caption><thead><tr><th scope="col">Fee item</th><th scope="col">Amount</th></tr></thead><tbody>{geckFees.map(item=><tr key={item.name}><th scope="row">{item.name}</th><td>{money(item.amount)}</td></tr>)}</tbody></table></div><Source href={geckSources.admission}>Official admission notice / page 2</Source></details>
 <details className={s.feeDetails}><summary>Quota details</summary><ul className={s.quotaNotes}>
 <li><strong>KEAM merit:</strong> CEE lists the annual base fee above; final payment depends on applicable concessions and additional charges.</li>
 <li><strong>Management:</strong> Not applicable in the 2024-25 college disclosure.</li>
 <li><strong>NRI:</strong> Separate quota and fee schedule: Data not found.</li>
 </ul><Source href={sources.disclosure}>College mandatory disclosure</Source></details>
 </section>;}

export function CollegePlacements(){return <section id="placements" className={s.section}>
<Heading icon="placements" title="PLACEMENTS" description="Published undergraduate outcomes, with reporting years and sources."/>
   <p className={s.note}>College-submitted NIRF 2025 Engineering data for all four-year UG programmes combined. Graduates completed within the stipulated duration; placed counts are students, not offers. Median salary is annual pay for placed graduates in that graduating year.</p>
   <div className={s.tableWrap}><table><caption>UG outcomes · NIRF 2025 submission, page 1</caption><thead><tr><th scope="col">Graduating year</th><th scope="col">Graduates</th><th scope="col">Placed</th><th scope="col">Median salary / year</th><th scope="col">Higher studies</th></tr></thead><tbody>{nirfOutcomes.map(row=><tr key={row.year}><th scope="row">{row.year}</th><td>{row.graduated}</td><td>{row.placed}</td><td>{money(row.median)}</td><td>{row.higherStudies}</td></tr>)}</tbody></table></div>
   <Source href={sources.nirf}>Read the college’s NIRF 2025 Engineering submission</Source>
  </section>;}

export function CollegeRecruiters(){return <section id="recruiters" className={s.section}>
   <Heading icon="recruiters" title="RECRUITERS" description="Selected names and logos from the official 2025–26 placement brochure."/>
   <ul className={s.recruiterGrid}>{geckRecruiters.filter(item=>['Larsen & Toubro','Yokogawa India','Schneider Electric','UST','Aarbee Structures','Sutherland','Ashok Leyland','TCS','HCLTech','TATA Electronics (Wistron)','Walkaroo','Stellantis'].includes(item.name)).map(item=><li key={item.name}><img src={item.logo} alt="" width={110} height={48} loading="lazy"/><span>{item.name}</span></li>)}</ul>
   <p className={s.note}>Historical recruiter mentions do not promise an upcoming campus drive, a role in your discipline, or a placement. A current drive calendar and role-level hiring counts: <strong>Data not found.</strong></p>
   <Source href={geckSources.brochure}>Placement brochure 2025–26 · recruiter and statistics pages</Source>
  </section>;}

export function CollegeSources(){return <section id="verification" className={s.section}>
   <Heading icon="sources" title="SOURCES & VERIFICATION" description={`Sources reviewed ${checkedOn}. Each figure keeps its own reporting year.`}/>
   <ul className={s.verificationList}>
    <li><Source href={sources.cee}>CEE Kerala</Source><p>KEAM allotment ranks, admission notices and applicable government fee orders.</p></li>
    <li><Source href={sources.nirf}>NIRF data submission</Source><p>Reported graduates, students placed, median salary and higher studies. Reporting year is separate from graduation year.</p></li>
    <li><Source href={sources.registry}>NBA registry</Source><p>Exact engineering programme, tier, validity dates and renewal status.</p></li>
    <li><Source href={sources.disclosure}>AICTE mandatory disclosure · 2024–25</Source><p>Faculty qualifications, infrastructure and laboratory equipment. Current 2026–27 disclosure: Data not found in the reviewed page.</p></li>
    <li><Source href={sources.ceeFees}>CEE 2026 fee schedule</Source><p>Official annual fees for government engineering colleges.</p></li>
    <li><Source href={geckSources.admission}>College admission notice</Source><p>Published tuition component, admission charges and deposits.</p></li>
    <li><Source href={geckSources.brochure}>College placement brochure</Source><p>Recruiter names and published placement information.</p></li>
   </ul>
  </section>;}
