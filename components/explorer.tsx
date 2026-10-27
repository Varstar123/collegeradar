'use client';
import { useEffect, useRef, useState } from 'react';
import parse, { domToReact, Element, type DOMNode, type HTMLReactParserOptions } from 'html-react-parser';
import home from '@/content/home.json';
import categoryDefinitions from '@/lib/keam-categories.json';
import type { College } from '@/lib/colleges';
import CollegeDirectory from './college-directory';
import { useShortlist } from './use-shortlist';
import HeroCarousel from './hero-carousel';
import ShortlistPopover from './shortlist-popover';
import FeedbackForm from './feedback-form';
import CommunityPreview from './community-preview';
import Link from 'next/link';
import { AuthTrigger } from './auth-overlay';
import dynamic from 'next/dynamic';
import AptitudeFeature from './aptitude-feature';
import InterestAssessment from './interest-assessment';
import AdmissionJourney from './admission-journey';
import { useCommunityActivity } from './use-community-activity';

const KeamGuide = dynamic(() => import('./keam-guide'), {
  loading: () => <p role="status">Loading KEAM guide…</p>,
});

export default function Explorer({ colleges, source, signedIn }: { colleges: College[]; source: string; signedIn: boolean }) {
  const { saved, toggle, status } = useShortlist(signedIn);
  const communityUnread = useCommunityActivity(signedIn);
  const hasCommunityUpdates = Object.values(communityUnread).some(Boolean);
  const [panel, setPanel] = useState<string | null>(null);
  const [interest, setInterest] = useState<{ area: string; courses: string[] } | null>(null);
  const [admissionFilters, setAdmissionFilters] = useState<{course:number;rank:string;category:string}|null>(null);
  const [checked, setChecked] = useState(false);
  const [activeSection, setActiveSection] = useState<'tools' | 'colleges' | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const header = useRef<HTMLElement>(null);
  useEffect(() => {
    const sections = (['tools', 'colleges'] as const).map(id => ({ id, element: document.getElementById(id) }));
    let frame = 0;
    const update = () => {
      frame = 0;
      const navBottom = Math.max(0, header.current?.getBoundingClientRect().bottom ?? 0);
      const readingLine = Math.min(navBottom + 80, window.innerHeight * .5);
      const active = sections.find(({ element }) => {
        if (!element) return false;
        const bounds = element.getBoundingClientRect();
        return bounds.top <= readingLine && bounds.bottom > readingLine;
      });
      setActiveSection(active?.id ?? null);
    };
    const schedule = () => { if (!frame) frame = window.requestAnimationFrame(update); };
    const observer = new ResizeObserver(schedule);
    sections.forEach(({ element }) => { if (element) observer.observe(element); });
    if (header.current) observer.observe(header.current);
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, []);
  useEffect(() => {
    const element = header.current;
    if (!element) return;
    const observer = new ResizeObserver(() => {
      element.parentElement?.style.setProperty('--home-nav-height', `${element.getBoundingClientRect().height}px`);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  useEffect(() => { if (panel) dialog.current?.showModal(); else dialog.current?.close(); }, [panel]);
  const selected = colleges.find(c => c.id === panel);
  const options: HTMLReactParserOptions = { replace(node) {
    if (!(node instanceof Element)) return;
    const id = node.attribs.id;
    if (node.name === 'header') return <><div className="home-carousel"><HeroCarousel onKeam={() => setPanel('keam-guide')} /></div><header ref={header} className="home-navbar"><div className="home-navbar__capsule">{domToReact(node.children as DOMNode[], options)}</div></header></>;
    if (node.name === 'a' && node.attribs.class === 'brand') return <a className="brand home-navbar__brand" href="#" aria-label="CollegeRadar home"><svg width="36" height="36" viewBox="0 0 36 36" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true"><circle cx="18" cy="18" r="14" /><circle cx="18" cy="18" r="9" /><circle cx="18" cy="18" r="3" fill="currentColor" stroke="none" /><path d="m18 18 11-11" strokeLinecap="round" /></svg>CollegeRadar</a>;
    if (node.name === 'footer') return <><FeedbackForm /><footer>{domToReact(node.children as DOMNode[])}</footer></>;
    if (node.attribs.class === 'hero') return <AptitudeFeature onStart={() => setPanel('quiz')} />;
    if (id === 'colleges') return <><CollegeDirectory key={JSON.stringify(admissionFilters)} admissionFilters={admissionFilters} colleges={colleges} saved={saved} toggle={toggle} onView={setPanel} interest={interest} onClearInterest={() => setInterest(null)} /><CommunityPreview /></>;
    if (node.name === 'nav' && node.attribs['aria-label'] === 'Main navigation') return <nav aria-label="Main navigation">
      <a href="#colleges" aria-current={activeSection === 'colleges' ? 'location' : undefined}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true"><path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2V5Z" /><path d="M9 3v16M15 5v16" /></svg><span>Explore colleges</span></a>
      <a href="#tools" aria-current={activeSection === 'tools' ? 'location' : undefined}><svg className="home-navbar__compass" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="m16 8-2.5 5.5L8 16l2.5-5.5L16 8Z" strokeLinejoin="round" /></svg><span>Find your direction</span></a>
      <Link href="/community" aria-label={hasCommunityUpdates ? 'Community, unread updates' : 'Community'}><span className="community-nav-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><circle cx="10" cy="8" r="3" /><path d="M3 21v-3a7 7 0 0 1 14 0v3M17 5a3 3 0 0 1 0 6M21 20v-3a5 5 0 0 0-3-4" /></svg>{hasCommunityUpdates && <span className="community-unread-dot" aria-hidden="true" />}</span><span>Community</span></Link>
    </nav>;
    if (id === 'tools') return <section className="aptitude-secondary"><div><h2>Already have your KEAM rank?</h2><p>Explore the official cutoff information you’ll need for your shortlist.</p></div><button className="outline" onClick={() => { setChecked(false); setPanel('predict'); }}>Explore rank & cutoff data ↗</button></section>;
    if (id === 'modal') return <></>;
    if (node.attribs.class === 'principles') return <></>;
    if (id === 'saved') return <div className="header-account-actions"><ShortlistPopover colleges={colleges} saved={saved} onRemove={toggle} onView={setPanel} />{signedIn ? <Link className="button header-sign-in" href="/account">My account</Link> : <AuthTrigger className="button header-sign-in">Sign in</AuthTrigger>}</div>;
    if (id === 'quiz') return <button className="text-button" onClick={() => { setPanel('quiz'); }}>Take the aptitude test ↗</button>;
    if (id === 'predict') return <button className="text-button" onClick={() => { setChecked(false); setPanel('predict'); }}>Open predictor ↗</button>;
  } };
  return <div className="home-page">{parse(home, options)}<AdmissionJourney onExplore={filters=>{setInterest(null);setAdmissionFilters(filters);}} onAptitude={() => setPanel('quiz')} /><p className="sr-only" role="status">{status}</p><dialog ref={dialog} className={panel === 'keam-guide' || panel === 'quiz' ? 'keam-guide-dialog' : undefined} onCancel={() => setPanel(null)} onClose={() => setPanel(null)} aria-label="CollegeRadar explorer"><div className="modal-head"><span className="brand">◉ CollegeRadar</span><button type="button" className="popup-close" aria-label="Close popup" onClick={() => setPanel(null)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg></button></div><div id="modal-body">
    {panel === 'keam-guide' && <KeamGuide />}
    {selected && <><p className="eyebrow">Research candidate · {selected.district}</p><h2>{selected.name}</h2><p className="notice">This is a research shell. Current affiliation, programmes, fees and outcomes await verification.</p><a href={selected.url} target="_blank" rel="noopener noreferrer">{selected.url.includes("last_rank") ? "View official CEE college record" : "Visit college website"} ↗</a>{['Courses & accreditation','Faculty & teaching','Branch-wise placements','Fees & scholarships','Hostel & food','Campus life','Safety & accessibility'].map(f => <div className="data-cell" key={f}><strong>{f}</strong><span>Awaiting dated evidence</span></div>)}</>}
    {<div hidden={panel !== 'quiz'}><InterestAssessment signedIn={signedIn} onResumeResults={() => setPanel('quiz')} onExplore={(area, courses) => { setInterest({ area, courses }); setPanel(null); requestAnimationFrame(() => document.getElementById('colleges')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })); }} /></div>}
    {panel === 'predict' && <><h2>{checked ? 'Official cutoff data is needed.' : 'Put your KEAM rank in context.'}</h2><p>Historical closing ranks cannot guarantee admission. Verified cutoff records have not been imported.</p>{checked ? <a href="https://www.cee.kerala.gov.in/keam2026/last_rank" target="_blank" rel="noopener noreferrer">View official CEE last-rank records ↗</a> : <form onSubmit={e => { e.preventDefault(); setChecked(true); }}><label>Engineering rank<input type="number" min="1" max="1000000" step="1" required /></label>{[['Category',...categoryDefinitions.categories.map(item=>item.code)],['Branch','Computer Science & Engineering','Electronics & Communication','Electrical & Electronics','Mechanical Engineering','Civil Engineering'],['Historical year','2026','2025'],['Allotment round','Phase 1','Phase 2','Phase 3'],['Quota','State merit','Other quota']].map(([label,...items]) => <label key={label}>{label}<select required><option value="">Choose {label.toLowerCase()}</option>{items.map(item => <option key={item} value={item}>{label==='Category'?`${item} - ${categoryDefinitions.categories.find(category=>category.code===item)?.name}`:item}</option>)}</select></label>)}<button className="button">Check data availability</button></form>}<p className="notice">No predictions are generated without reviewed official data for the exact year, branch, category, quota and round.</p></>}
  </div></dialog></div>;
}
