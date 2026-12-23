'use client';
import {useState} from 'react';
import Image from 'next/image';
import AssessmentOptions from './assessment-options';
import s from './aptitude-feature.module.css';

const areas=[
 {id:'computing',label:'Computing',project:'Write the code that helps a rover find its way.'},
 {id:'electronics',label:'Electronics',project:'Connect sensors and circuits to make a device respond.'},
 {id:'mechanical',label:'Mechanical',project:'Explore how motion, materials and energy power a machine.'},
 {id:'civil',label:'Civil',project:'Design structures that connect people and places.'},
 {id:'process',label:'Process',project:'Turn materials into useful products with less waste.'},
];

export default function AptitudeFeature({onStart}:{onStart:()=>void}){
 const [compare,setCompare]=useState(false),[selected,setSelected]=useState<string|null>(null);
 const area=areas.find(item=>item.id===selected);
 return <section className={s.feature} id="tools" aria-labelledby="aptitude-feature-title">
  <div className={s.ruler} aria-hidden="true"/>
  <div className={s.sheetHead}><span><span className={s.compass} aria-hidden="true">↗</span> Your engineering sketchbook</span><span>Free B.Tech branch finder</span></div>
  <div className={s.layout}>
   <div className={s.copy}>
    <h2 id="aptitude-feature-title">Find your kind of engineering.</h2>
    <p>A little reasoning. A little curiosity. <br/>A clearer next step.</p>
    <button className={s.start} aria-label="Start my free check" onClick={onStart}>Take the free B.Tech test <span aria-hidden="true">↗</span></button>
    <ul className={s.facts} aria-label="Test format">
     <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M6 3h9l4 4v14H6zM14 3v5h5M9 12h7M9 16h5"/></svg><span><strong>30 reasoning questions</strong><small>36 minutes · Five reasoning areas</small></span></li>
     <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M9 18h6M10 21h4M8 14a7 7 0 1 1 8 0c-1 1-1 2-1 2H9s0-1-1-2Z"/></svg><span><strong>20 project interests</strong><small>Untimed · Follow your curiosity</small></span></li>
    </ul>
    <p className={s.free}>Free results. Sign in only to see your report.</p>
    <button className={s.detailsLink} onClick={()=>setCompare(!compare)} aria-expanded={compare} aria-controls="assessment-plan-details">{compare?'Hide assessment options':'What’s included?'} <span aria-hidden="true">{compare?'−':'+'}</span></button>
   </div>
   <div className={s.artwork}>
    <div className={s.drawing}>
     <Image src="/images/engineering-blueprint.webp" width={1536} height={1024} sizes="(max-width: 800px) 90vw, 55vw" alt="Engineering sketches of a rover, circuit board, turbine, truss bridge and process vessels." className={s.illustration}/>
     {areas.map(item=><button key={item.id} className={`${s.area} ${s[item.id]}`} aria-pressed={selected===item.id} aria-controls="blueprint-project" onClick={()=>setSelected(selected===item.id?null:item.id)}>{item.label}<span aria-hidden="true">↗</span></button>)}
    </div>
    <p className={s.project} id="blueprint-project" aria-live="polite">{area?<><strong>{area.label}:</strong> {area.project}</>:<>Every sketch starts with a question. <strong>Tap an area to explore.</strong></>}</p>
   </div>
  </div>
  <div className={s.bottom}><p><span aria-hidden="true">✧</span> Explore your strengths and interests. <span>Not an admission prediction.</span></p></div>
  {compare&&<div className={s.options} id="assessment-plan-details"><AssessmentOptions onStart={onStart}/></div>}
 </section>;
}
