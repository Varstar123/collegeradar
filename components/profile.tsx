'use client';
import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import CampusGallery from './campus-gallery';
import {collegePhotos} from '@/lib/college-photos';
import {AccountTrigger} from './account-panel';
import type {CollegeEdit} from '@/lib/local-admin-types';
import {useShortlist} from './use-shortlist';
import {campusPhotos,geckSources} from '@/lib/geck-profile';
import s from './college-profile.module.css';
import Heading from './college-section-heading';
import type {CollegeProfileIdentity} from '@/lib/college-profile-types';
import {collegeSections,collegeSectionOffset,currentCollegeSection} from '@/lib/college-navigation';

export default function Profile({studentRatings,writtenReviews,signedIn,localDetails,researchDetails,college}:{studentRatings:React.ReactNode;writtenReviews:React.ReactNode;signedIn:boolean;localDetails?:CollegeEdit;college?:CollegeProfileIdentity;researchDetails:{admissions:React.ReactNode;fees:React.ReactNode;placements:React.ReactNode;recruiters:React.ReactNode;sources:React.ReactNode}}){
 const baseIdentity=college??{id:'geck',name:'Government Engineering College Kozhikode',address:'West Hill, Kozhikode, Kerala',website:geckSources.home,photos:campusPhotos,reviewedOn:'31 October 2026'};
 const identity={...baseIdentity,photos:collegePhotos(baseIdentity.id,baseIdentity.photos)};
 const {saved,toggle,status}=useShortlist(signedIn);
 const [active,setActive]=useState('admissions'),nav=useRef<HTMLElement>(null);
 useEffect(()=>{
  let frame=0;
  const update=()=>{
   frame=0;
   const navHeight=nav.current?.getBoundingClientRect().height??60,scrollPadding=parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)||0;
   const sections=collegeSections.map(section=>document.getElementById(section.id));
   const tops=sections.map(section=>section?.getBoundingClientRect().top??Infinity);
   const offsets=sections.map(section=>collegeSectionOffset(navHeight,scrollPadding,section?parseFloat(getComputedStyle(section).scrollMarginTop)||0:0));
   setActive(currentCollegeSection(tops,offsets,window.scrollY+window.innerHeight>=document.documentElement.scrollHeight-4));
  };
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(update);};
  window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);
  const observer=typeof ResizeObserver==='undefined'?null:new ResizeObserver(schedule);
  const main=nav.current?.parentElement;if(main)observer?.observe(main);schedule();
  return()=>{window.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule);observer?.disconnect();cancelAnimationFrame(frame);};
 },[]);
 useEffect(()=>{
  const container=nav.current,link=container?.querySelector<HTMLAnchorElement>(`a[href="#${active}"]`);if(!container||!link)return;
  const outer=container.getBoundingClientRect(),inner=link.getBoundingClientRect();
  if(inner.left<outer.left+8||inner.right>outer.right-8)container.scrollTo({left:container.scrollLeft+inner.left-outer.left-(outer.width-inner.width)/2,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
 },[active]);
 return <div className={s.page}>
  <a className="skip-link" href="#admissions">Skip to college details</a>
  <header className={s.header}><Link className={s.brand} href="/">◉ CollegeRadar</Link><Link href="/#colleges">← All colleges</Link><div className={s.headerActions}><button className={s.secondary} aria-pressed={saved.includes(identity.id)} onClick={()=>toggle(identity.id)}>{saved.includes(identity.id)?'✓ Saved':'Save college'}</button>{signedIn&&<AccountTrigger/>}</div></header>
  <main className={s.main}>
   <div className={s.heading}><div><span className={s.tag}>{identity.typeLabel??'Government engineering college'}</span><h1>{localDetails?.name||identity.name}</h1><p>{localDetails?.address||identity.address} <span aria-hidden="true">·</span> <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(identity.name)}`} target="_blank" rel="noopener noreferrer">View on map ↗</a></p>{localDetails?.overview&&<p>{localDetails.overview}</p>}</div><a className={s.website} href={localDetails?.url||identity.website} target="_blank" rel="noopener noreferrer" aria-label={`${identity.websiteLabel??'Official website'} (opens in a new tab)`}>{identity.websiteLabel??'Official website'} ↗</a></div>
   <CampusGallery photos={identity.photos} name={localDetails?.name||identity.name}/>
   <nav ref={nav} className={s.sectionNav} aria-label="College sections">{collegeSections.map(section=><a key={section.id} href={`#${section.id}`} aria-current={active===section.id?'location':undefined} onClick={()=>setActive(section.id)}>{section.label}</a>)}</nav>
   {researchDetails.admissions}
   {researchDetails.fees}
   {researchDetails.placements}
   {researchDetails.recruiters}
   <section id="student-ratings" className={s.section}><Heading icon="ratings" title="SURVEY RATINGS" description="Survey ratings from verified current students of this college."/>{studentRatings}</section>

   <section id="written-reviews" className={s.section}><Heading icon="reviews" title="STUDENT REVIEWS" description="Written reviews from students and alumni."/>{writtenReviews}</section>



   {researchDetails.sources}
   <footer className={s.footer}><span>{identity.reviewedOn?`College sources reviewed ${identity.reviewedOn} · Figures retain their reporting year`:'Directory profile · Detailed college research is in progress'}</span><a href={localDetails?.url||identity.website} target="_blank" rel="noopener noreferrer">{identity.websiteLabel?'View directory reference':'Confirm current details with the college'} ↗</a></footer>
  </main>
  <p className="sr-only" role="status">{status}</p>
 </div>;
}
