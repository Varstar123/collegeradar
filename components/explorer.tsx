'use client';
import { useEffect, useRef, useState } from 'react';
import parse, { domToReact, Element, type DOMNode, type HTMLReactParserOptions } from 'html-react-parser';
import home from '@/content/home.json';
import categoryDefinitions from '@/lib/keam-categories.json';
import type { College } from '@/lib/colleges';
import CollegeDirectory from './college-directory';
import { useShortlist } from './use-shortlist';
import HeroCarousel from './hero-carousel';
import FeedbackForm from './feedback-form';
import CommunityPreview from './community-preview';
import Link from 'next/link';
import { AuthTrigger } from './auth-overlay';
import dynamic from 'next/dynamic';
import AptitudeFeature from './aptitude-feature';
import InterestAssessment from './interest-assessment';
import AdmissionJourney from './admission-journey';

const KeamGuide = dynamic(() => import('./keam-guide'), {
  loading: () => <p role="status">Loading KEAM guide…</p>,
});

export default function Explorer({ colleges, source, signedIn }: { colleges: College[]; source: string; signedIn: boolean }) {
  const { saved, toggle, status } = useShortlist(signedIn);
  const [panel, setPanel] = useState<string | null>(null);
  const [interest, setInterest] = useState<{ area: string; courses: string[] } | null>(null);
  const [admissionFilters, setAdmissionFilters] = useState<{course:number;rank:string;category:string}|null>(null);
  const [checked, setChecked] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (panel) dialog.current?.showModal(); else dialog.current?.close(); }, [panel]);
  const selected = colleges.find(c => c.id === panel);
  const options: HTMLReactParserOptions = { replace(node) {
    if (!(node instanceof Element)) return;
    const id = node.attribs.id;
    if (node.name === 'footer') return <><FeedbackForm /><footer>{domToReact(node.children as DOMNode[])}</footer></>;
    if (node.attribs.class === 'hero') return <><HeroCarousel onKeam={() => setPanel('keam-guide')} /><AptitudeFeature onStart={() => setPanel('quiz')} /></>;
    if (id === 'colleges') return <><CollegeDirectory key={JSON.stringify(admissionFilters)} admissionFilters={admissionFilters} colleges={colleges} saved={saved} toggle={toggle} onView={setPanel} interest={interest} onClearInterest={() => setInterest(null)} /><CommunityPreview /></>;
    if (node.name === 'nav' && node.attribs['aria-label'] === 'Main navigation') return <nav aria-label="Main navigation">{domToReact(node.children as DOMNode[])}<Link href="/community">Community</Link></nav>;
    if (id === 'tools') return <section className="aptitude-secondary"><div><h2>Already have your KEAM rank?</h2><p>Explore the official cutoff information you’ll need for your shortlist.</p></div><button className="outline" onClick={() => { setChecked(false); setPanel('predict'); }}>Explore rank & cutoff data ↗</button></section>;
    if (id === 'modal') return <></>;
    if (node.attribs.class === 'principles') return <></>;
    if (id === 'saved') return <div className="header-account-actions"><button className="outline header-saved" aria-label={`Saved colleges (${saved.length})`} title="Saved colleges" onClick={() => setPanel('saved')}><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4V3Z" /></svg><span>{saved.length}</span></button>{signedIn ? <Link className="button header-sign-in" href="/account">My account</Link> : <AuthTrigger className="button header-sign-in">Sign in</AuthTrigger>}</div>;
    if (id === 'quiz') return <button className="text-button" onClick={() => { setPanel('quiz'); }}>Take the aptitude test ↗</button>;
    if (id === 'predict') return <button className="text-button" onClick={() => { setChecked(false); setPanel('predict'); }}>Open predictor ↗</button>;
  } };
  return <>{parse(home, options)}<AdmissionJourney onExplore={filters=>{setInterest(null);setAdmissionFilters(filters);}} onAptitude={() => setPanel('quiz')} /><p className="sr-only" role="status">{status}</p><dialog ref={dialog} className={panel === 'keam-guide' || panel === 'quiz' ? 'keam-guide-dialog' : undefined} onCancel={() => setPanel(null)} onClose={() => setPanel(null)} aria-label="CollegeRadar explorer"><div className="modal-head"><span className="brand">◉ CollegeRadar</span><button className="outline" onClick={() => setPanel(null)}>Close ×</button></div><div id="modal-body">
    {panel === 'keam-guide' && <KeamGuide />}
    {panel === 'saved' && <><h2>Your college shortlist</h2><p>Saved on this browser. Research coverage is still in progress.</p>{colleges.filter(c => saved.includes(c.id)).map(c => <div key={c.id}><h3>{c.name}</h3><p>{c.district} · Evidence pending</p><button className="save" onClick={() => toggle(c.id)}>Remove</button></div>)}{!colleges.some(c => saved.includes(c.id)) && <p>No saved colleges yet.</p>}</>}
    {selected && <><p className="eyebrow">Research candidate · {selected.district}</p><h2>{selected.name}</h2><p className="notice">This is a research shell. Current affiliation, programmes, fees and outcomes await verification.</p><a href={selected.url} target="_blank" rel="noopener noreferrer">{selected.url.includes("last_rank") ? "View official CEE college record" : "Visit college website"} ↗</a>{['Courses & accreditation','Faculty & teaching','Branch-wise placements','Fees & scholarships','Hostel & food','Campus life','Safety & accessibility'].map(f => <div className="data-cell" key={f}><strong>{f}</strong><span>Awaiting dated evidence</span></div>)}</>}
    {<div hidden={panel !== 'quiz'}><InterestAssessment onExplore={(area, courses) => { setInterest({ area, courses }); setPanel(null); requestAnimationFrame(() => document.getElementById('colleges')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })); }} /></div>}
    {panel === 'predict' && <><h2>{checked ? 'Official cutoff data is needed.' : 'Put your KEAM rank in context.'}</h2><p>Historical closing ranks cannot guarantee admission. Verified cutoff records have not been imported.</p>{checked ? <a href="https://www.cee.kerala.gov.in/keam2026/last_rank" target="_blank" rel="noopener noreferrer">View official CEE last-rank records ↗</a> : <form onSubmit={e => { e.preventDefault(); setChecked(true); }}><label>Engineering rank<input type="number" min="1" max="1000000" step="1" required /></label>{[['Category',...categoryDefinitions.categories.map(item=>item.code)],['Branch','Computer Science & Engineering','Electronics & Communication','Electrical & Electronics','Mechanical Engineering','Civil Engineering'],['Historical year','2026','2025'],['Allotment round','Phase 1','Phase 2','Phase 3'],['Quota','State merit','Other quota']].map(([label,...items]) => <label key={label}>{label}<select required><option value="">Choose {label.toLowerCase()}</option>{items.map(item => <option key={item} value={item}>{label==='Category'?`${item} - ${categoryDefinitions.categories.find(category=>category.code===item)?.name}`:item}</option>)}</select></label>)}<button className="button">Check data availability</button></form>}<p className="notice">No predictions are generated without reviewed official data for the exact year, branch, category, quota and round.</p></>}
  </div></dialog></>;
}
