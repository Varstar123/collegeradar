'use client';
import { useEffect, useId, useLayoutEffect, useReducer, useRef, useState, type ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';
import catalogue from '@/lib/onboarding-catalogue.json';
import categoryDefinitions from '@/lib/keam-categories.json';
import { journeyPages, journeyPagePosition, journeyPath, matchingClosingRanks, nextJourneyStep, parseJourneyRank, type ClosingRankRow, type JourneyAnswers, type JourneyStep } from '@/lib/admission-journey';
import { initialJourneyNavigation, journeyDurationMs, journeyNavigationReducer, journeyOrbitFrames } from '@/lib/admission-motion';
import styles from './admission-journey.module.css';
import { useAuthOverlay } from './auth-overlay';
function Icon({name}:{name:string}){
 const paths:Record<string,ReactNode>={
 cap:<><path d="m2 8 10-5 10 5-10 5L2 8ZM6 10v6c3 3 9 3 12 0v-6m4-2v7"/></>,
 people:<><circle cx="8" cy="8" r="3"/><circle cx="17" cy="10" r="2.5"/><path d="M2 21v-2a6 6 0 0 1 12 0v2m1-6a5 5 0 0 1 7 5v1"/></>,
 book:<><path d="M12 6c-3-2-6-2-10-1v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1Zm0 0v14"/></>,
 medal:<><circle cx="12" cy="9" r="6"/><path d="m8 14-1 7 5-3 5 3-1-7m-7-5 2 2 4-4"/></>,
 compass:<><circle cx="12" cy="12" r="9"/><path d="m16 8-3 5-5 3 3-5 5-3Z"/></>,
 spark:<><path d="m12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3 3-7Z"/><path d="m20 2 1 2 2 1"/></>,
 arrow:<path d="M4 12h16m-6-6 6 6-6 6"/>,
 back:<path d="M20 12H4m6-6-6 6 6 6"/>,
 check:<path d="m5 12 4 4L19 6"/>,
 close:<path d="m6 6 12 12M6 18 18 6"/>,
 search:<><circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/></>,
 campus:<><path d="m2 9 10-6 10 6H2ZM5 9v11m7-11v11m7-11v11M2 21h20"/></>,
 chart:<><path d="M4 20V10m8 10V4m8 16v-7"/></>,
 };
 return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]||paths.compass}</svg>;
}
const audiences=[{value:'plus_two',icon:'cap',label:'Finding my first college',detail:'Student after Plus Two',tone:'blue'},{value:'parent',icon:'people',label:'Here for my child',detail:'Parent or guardian',tone:'rose'},{value:'btech',icon:'book',label:'Already on campus',detail:'Current B.Tech student',tone:'mint'},{value:'alumni',icon:'medal',label:'Been there, graduated',detail:'College alumni',tone:'gold'}];


function categoryLabel(code:string){const category=categoryDefinitions.categories.find(item=>item.code===code);return category?`${code} \u00b7 ${category.name}`:code;}
function courseLabel(name:string){if(name==='B.Tech. (Agrl. Engg.)')return 'Agricultural Engineering (B.Tech.)';return name.includes('including Block Chain')&&!name.endsWith(')')?`${name})`:name;}
function courseSearch(name:string){const text=name.toLowerCase();return `${text} ${text.includes('computer science')?'cse computing coding':''} ${text.includes('artificial intelligence')?'ai':''} ${text.includes('electronics & communication')?'ece':''} ${text.includes('electrical & electronics')?'eee':''} ${text.includes('mechanical')?'me machines':''}`;}
export default function AdmissionJourney({onAptitude,onExplore}:{onAptitude:()=>void;onExplore:(filters:{course:number;rank:string;category:string})=>void}){
 const openAuth=useAuthOverlay();
 const searchParams=useSearchParams();
 const authRequested=useRef(Boolean(searchParams.get('auth')));
 const [open,setOpen]=useState(false);
 const surveyStarted=useRef(false);
 useEffect(()=>{
  if(authRequested.current)return;
  let timer:ReturnType<typeof setTimeout>|undefined;
  const schedule=()=>{timer=setTimeout(()=>{
   if(surveyStarted.current||document.querySelector('dialog[open]'))return;
   surveyStarted.current=true;
   setOpen(true);
  },10000);};
  if(document.readyState==='complete')schedule();
  else window.addEventListener('load',schedule,{once:true});
  return()=>{window.removeEventListener('load',schedule);clearTimeout(timer);};
 },[]);
 const [navigation,navigate]=useReducer(journeyNavigationReducer,initialJourneyNavigation);
 const {step,phase}=navigation;const turning=phase==='moving';const busy=phase!=='idle';
 const transitionLock=useRef(false);
 const [answers,setAnswers]=useState<JourneyAnswers>({audience:'',admission:'',branch:'',course:null,rank:'',category:'SM'});
 const [search,setSearch]=useState('');const [error,setError]=useState('');const [results,setResults]=useState<ClosingRankRow[]>([]);const [loading,setLoading]=useState(false);
 const scene=useRef<HTMLDivElement>(null);const dialog=useRef<HTMLDialogElement>(null);const heading=useRef<HTMLHeadingElement>(null);const lastTrigger=useRef<HTMLElement|null>(null);const id=useId();
 const path=journeyPath(answers.branch);const index=path.indexOf(step);const selectedCourse=answers.course!==null?courseLabel(catalogue.courses[answers.course]):'';
 useEffect(()=>{
  if(!open)return;const element=dialog.current;lastTrigger.current=document.activeElement as HTMLElement;const overflow=document.body.style.overflow;element?.showModal();document.body.style.overflow='hidden';
  return()=>{element?.close();document.body.style.overflow=overflow;lastTrigger.current?.focus?.({preventScroll:true});};
 },[open]);
 useLayoutEffect(()=>{transitionLock.current=busy;},[busy]);
 useEffect(()=>{if(open&&!busy)heading.current?.focus({preventScroll:true});},[open,step,busy]);
 useLayoutEffect(()=>{
  if(navigation.phase!=='moving'||!open)return;
  const root=scene.current;
  const incoming=root?.querySelector<HTMLElement>(`[data-step="${navigation.step}"]`);
  const outgoing=root?.querySelector<HTMLElement>(`[data-step="${navigation.from}"]`);
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  let disposed=false;let settled=false;
  const complete=()=>{
   if(disposed||settled)return;
   settled=true;
   navigate({type:'motion-finished',sequence:navigation.sequence});
  };
  if(!root||!incoming||!outgoing||motion.matches||typeof incoming.animate!=='function'){complete();return;}
  const style=getComputedStyle(root);
  const geometry={width:incoming.offsetWidth,offsetFraction:parseFloat(style.getPropertyValue('--paper-offset'))/100,tilt:parseFloat(style.getPropertyValue('--paper-tilt')),roll:parseFloat(style.getPropertyValue('--paper-roll')),depth:parseFloat(style.getPropertyValue('--paper-depth'))};
  const duration=journeyDurationMs(style.getPropertyValue('--turn-duration'));
  const timing:KeyframeAnimationOptions={duration,easing:style.getPropertyValue('--turn-ease').trim(),fill:'both'};
  const animateSheet=(sheet:HTMLElement,side:'left'|'right',entering:boolean)=>{
   const frames=journeyOrbitFrames(side,entering,geometry);
   return [sheet.animate(frames.travel,timing),(sheet.firstElementChild as HTMLElement).animate(frames.spin,timing)];
  };
  const animations=[...animateSheet(incoming,navigation.direction===1?'right':'left',true),...animateSheet(outgoing,navigation.direction===1?'left':'right',false)];
  const start=document.timeline.currentTime;
  if(typeof start==='number')for(const animation of animations)animation.startTime=start;
  let finished=0;
  for(const animation of animations)animation.onfinish=()=>{finished++;if(finished===animations.length)complete();};
  const timer=setTimeout(complete,duration+300);
  const onMotionChange=()=>{if(motion.matches)complete();};
  motion.addEventListener('change',onMotionChange);
  window.addEventListener('resize',complete,{once:true});
  return()=>{disposed=true;clearTimeout(timer);motion.removeEventListener('change',onMotionChange);window.removeEventListener('resize',complete);for(const animation of animations){animation.onfinish=null;animation.cancel();}};
 },[navigation,open]);
 useEffect(()=>{
  if(step!=='results'||answers.course===null||!open)return;let active=true;setLoading(true);setError('');
  import('@/lib/onboarding-cutoffs.json').then(data=>{if(!active)return;setResults(matchingClosingRanks(data.default,answers.course!,answers.category,answers.rank?parseJourneyRank(answers.rank):null));setLoading(false);}).catch(()=>{if(active){setLoading(false);setError('Could not load the cutoff records. Go back and try again.');}});
  return()=>{active=false;};
 },[step,answers.course,answers.category,answers.rank,open]);
 function finish(aptitude=false,browse=false){setOpen(false);transitionLock.current=false;navigate({type:'cancel'});if(aptitude)onAptitude();if(browse)requestAnimationFrame(()=>document.getElementById('colleges')?.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'}));}
 function go(next:JourneyStep){
  if(next==='results'&&answers.course!==null){onExplore({course:answers.course,rank:answers.rank,category:answers.category});finish(false,true);return;}
  if(transitionLock.current||busy||next===step)return;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  transitionLock.current=!reduced;
  setError('');
  if(next==='results'){setResults([]);setLoading(true);}
  navigate({type:'start',to:next,direction:journeyPages.indexOf(next)>journeyPages.indexOf(step)?1:-1,reduced});
 }
 function answer(field:'audience'|'admission'|'branch',value:string){
  if(transitionLock.current||busy)return;
  setAnswers(previous=>({...previous,[field]:value}));
  if(field==='audience'&&(value==='btech'||value==='alumni')){
   finish();
   openAuth('signup',value==='btech'?'student':'alumni');
   return;
  }
  go(nextJourneyStep(step,value));
 }
 function choice(value:string,label:string,detail:string,icon:string,field:'admission'|'branch'){return <button className={styles.choice} data-tone={field==='admission'?(value==='yes'?'blue':'rose'):(value==='yes'?'mint':'gold')} data-selected={answers[field]===value} type="button" onClick={()=>answer(field,value)}><span className={styles.choiceIcon}><Icon name={icon}/></span><span><strong>{label}</strong><small>{detail}</small></span><Icon name="arrow"/></button>;}
 function renderStep(page:JourneyStep){
  const displayLoading=page==='results'&&(step!=='results'||loading);
  if(page==='audience')return <><h2 ref={heading} tabIndex={-1} id={`${id}-title`}>What best describes you?</h2><div className={styles.audienceGrid}>{audiences.map(item=><button type="button" key={item.value} data-tone={item.tone} data-selected={answers.audience===item.value} className={styles.audience} onClick={()=>answer('audience',item.value)}><span className={styles.roleIcon}><Icon name={item.icon}/></span><strong>{item.label}</strong><small>{item.detail}</small><span className={styles.choiceArrow}><Icon name="arrow"/></span></button>)}</div></>;
  if(page==='admission')return <><span className={styles.largeIcon}><Icon name="campus"/></span><h2 ref={heading} tabIndex={-1} id={`${id}-title`}>Looking for a college, but not sure where to start?</h2><div className={styles.choices}>{choice('yes','Yes, I could use a little clarity','Help me find my way.','compass','admission')}{choice('no','No, I’m just exploring','Let’s see what’s out there.','campus','admission')}</div></>;
  if(page==='branch')return <><span className={styles.largeIcon}><Icon name="compass"/></span><h2 ref={heading} tabIndex={-1} id={`${id}-title`}>Still deciding which branch to choose?</h2><div className={styles.choices}>{choice('yes','Yes, I’m still figuring it out','Start with what I enjoy.','spark','branch')}{choice('no','I have a course in mind','Show me where I can study it.','check','branch')}</div></>;
  if(page==='aptitude')return <div className={styles.featurePanel}><div className={styles.sparkArt} aria-hidden="true"><span/><Icon name="spark"/><i/><b/></div><h2 ref={heading} tabIndex={-1} id={`${id}-title`}>Explore B.Tech branches before you choose?</h2><p className={styles.description}>Try 30 engineering reasoning questions in 36 minutes, then 20 untimed project-interest questions to find B.Tech courses to explore.</p><div className={styles.testFacts}><span><Icon name="check"/>Free to try</span><span><Icon name="check"/>Reasoning + project interests</span></div><button className={styles.primary} type="button" onClick={()=>finish(true)}>Take the free B.Tech check<Icon name="arrow"/></button><button className={styles.textButton} type="button" onClick={()=>go('course')}>I’d rather choose a course</button><p className={styles.footnote}>A course-exploration starter, not a validated aptitude test or KEAM admission prediction.</p></div>;
  if(page==='course')return <><h2 ref={heading} tabIndex={-1} id={`${id}-title`}>Which course interests you?</h2><p className={styles.description}>Search all {catalogue.courses.length} branch labels in the official 2025 CEE engineering allotment report.</p><label className={styles.search}><Icon name="search"/><span className={styles.srOnly}>Search courses</span><input type="search" value={search} onChange={event=>setSearch(event.target.value)} placeholder="Try computer science, civil, AI…"/></label><fieldset className={styles.courseList}><legend className={styles.srOnly}>Choose a course</legend>{catalogue.courses.map((course,i)=>({course,i})).filter(item=>search.toLowerCase().trim().split(/\s+/).every(word=>courseSearch(item.course).includes(word))).map(item=><label key={item.i} className={styles.course} data-tone={['blue','rose','mint','gold'][item.i%4]} data-selected={answers.course===item.i}><input type="radio" name="journey-course" checked={answers.course===item.i} onChange={()=>setAnswers(old=>({...old,course:item.i}))}/><span>{courseLabel(item.course)}</span>{answers.course===item.i&&<Icon name="check"/>}</label>)}{!catalogue.courses.some(course=>search.toLowerCase().trim().split(/\s+/).every(word=>courseSearch(course).includes(word)))&&<p className={styles.empty}>No matching course. Try a broader search.</p>}</fieldset><button type="button" className={styles.primary} disabled={answers.course===null} onClick={()=>go('rank')}>That’s my direction<Icon name="arrow"/></button></>;
  if(page==='rank')return <><span className={styles.largeIcon}><Icon name="chart"/></span><h2 ref={heading} tabIndex={-1} id={`${id}-title`}>What’s your KEAM engineering rank?</h2><p className={styles.description}>We’ll compare it with historical closing ranks for <strong>{selectedCourse}</strong>.</p><form className={styles.rankForm} onSubmit={event=>{event.preventDefault();if(parseJourneyRank(answers.rank)===null){setError('Enter a whole-number rank between 1 and 10,00,000.');return;}go('results');}}><label htmlFor={`${id}-rank`}>Engineering rank (overall)<input id={`${id}-rank`} type="text" inputMode="numeric" pattern="[0-9]+" maxLength={7} autoComplete="off" placeholder="e.g. 12500" value={answers.rank} onChange={event=>{setAnswers(old=>({...old,rank:event.target.value}));setError('');}} required/></label><label htmlFor={`${id}-category`}>Allotment category<select id={`${id}-category`} value={answers.category} onChange={event=>setAnswers(old=>({...old,category:event.target.value}))}>{categoryDefinitions.categories.map(category=><option key={category.code} value={category.code}>{categoryLabel(category.code)}</option>)}</select></label>{error&&<p className={styles.error} role="alert">{error}</p>}<button className={styles.primary}>Find colleges to explore<Icon name="arrow"/></button></form><button className={styles.textButton} type="button" onClick={()=>{if(answers.course!==null){onExplore({course:answers.course,rank:'',category:answers.category});finish(false,true);}}}>I don’t have a rank yet</button><p className={styles.footnote}>Comparison: 2025 Phase 2, selected category. Fee-waiver, PwD, minority and other special quotas are not compared. Current admission eligibility is not assessed. Your rank stays in this browser.</p></>;
  return <><h2 ref={heading} tabIndex={-1} id={`${id}-title`}>{displayLoading?'Finding your starting shortlist…':results.length?`${results.length} ${results.length===1?'college':'colleges'} to explore`:'No matching colleges'}</h2><p className={styles.description}>{selectedCourse}</p><div className={styles.resultContext}><span>2025 · Phase 2</span><span>{categoryLabel(answers.category)}</span>{answers.rank&&<span>Rank {Number(answers.rank).toLocaleString('en-IN')}</span>}</div><p className={styles.resultNote}>{answers.rank?'Green means your rank is within the published closing rank for this course at that college, in your selected category and phase. This historical match does not guarantee admission.':'These colleges offered this course in the 2025 allotment report. Current availability and admission requirements may differ.'}</p><div className={styles.results} aria-busy={displayLoading}>{displayLoading?<div className={styles.skeleton}><span/><span/><span/></div>:error?<p className={styles.error} role="alert">{error}</p>:results.map(row=>{
 const college=catalogue.colleges.find(c=>c.code===row.college)!;
 const closingRank=row.ranks[answers.category];
 return <article className={styles.resultCard} key={`${row.college}:${row.course}`}>
  <span className={styles.resultIcon}><Icon name="check"/></span>
  <div className={styles.resultBody}>
   <h3>{college.name}</h3>
   <p className={styles.resultCourse}>{courseLabel(catalogue.courses[row.course])}</p>
   <div className={styles.resultMeta}><span>{college.code}</span><span>{catalogue.year} &middot; Phase {catalogue.phase}</span><span>{categoryLabel(answers.category)}</span></div>
   <div className={styles.resultBottom}>
    <div className={styles.resultCutoff}><span>Closing rank for this course</span><strong>{closingRank!==null&&closingRank!==undefined?closingRank.toLocaleString('en-IN'):'Not published'}</strong></div>
    <a className={styles.resultSource} href={`${catalogue.source}#page=${row.page}`} aria-label={`View official cutoff for ${courseLabel(catalogue.courses[row.course])} at ${college.name}, page ${row.page}`} target="_blank" rel="noopener noreferrer">CEE record<Icon name="arrow"/></a>
   </div>
  </div>
 </article>;
})}{!displayLoading&&!error&&!results.length&&<p className={styles.empty}>No matches in this historical phase for these details. That does not mean you cannot apply. Try another course or category, and check current CEE rules.</p>}</div><div className={styles.resultsFooter}><a href={catalogue.source} target="_blank" rel="noopener noreferrer">Source: CEE Kerala · 30 July 2025</a><button className={styles.primary} type="button" onClick={()=>finish(false,true)}>Explore the site<Icon name="arrow"/></button></div></>;
 }
 if(!open)return <button className={styles.reopen} type="button" onClick={()=>{surveyStarted.current=true;transitionLock.current=false;navigate({type:'reset'});setOpen(true);}} aria-label="Find my path, new feature. Open the college guidance questions" title="Find my path - New feature"><Icon name="compass"/><span>Find my path</span><span className={styles.newFeatureDot} aria-hidden="true"/></button>;
 return <dialog ref={dialog} className={styles.overlay} aria-label="College guidance" aria-labelledby={`${id}-title`} onCancel={event=>{event.preventDefault();finish();}}><div className={styles.shell}><header className={styles.header}><span className={styles.brand}><Icon name="compass"/>CollegeRadar</span><button type="button" className={`${styles.skip} popup-close`} aria-label="Close college guidance" onClick={()=>finish()}><Icon name="close"/></button></header><div ref={scene} className={styles.scene} data-turning={turning} aria-busy={busy}>
 {journeyPages.map(page=>{
  const position=journeyPagePosition(page,step,answers.branch);
  if(position==='before'||position==='after')return null;
  const active=position==='active';
  const motionRole=turning?(active?'incoming':page===navigation.from?'outgoing':'background'):undefined;
  return <div key={page} className={styles.sheet} data-step={page} data-position={position} data-motion-role={motionRole} aria-hidden={!active} inert={!active||busy}>
   <div className={styles.paper}>
    <div className={styles.card}>{active&&<div className={styles.pageContent} data-page-content>{index>0&&<button type="button" className={styles.back} disabled={busy} onClick={()=>go(path[index-1])}><Icon name="back"/>Back</button>}{renderStep(page)}</div>}</div>
    <div className={styles.cardBack} aria-hidden="true"/>
   </div>
  </div>;
 })}
 </div></div></dialog>;
}
