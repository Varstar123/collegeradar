'use client';
import { useEffect, useState } from 'react';
import type { CollegePhoto } from '@/lib/geck-profile';

export default function CollegePhotoCarousel({ photos, onEnlarge }: { photos: CollegePhoto[]; onEnlarge: (photo: CollegePhoto) => void }) {
  const [active,setActive] = useState(0);
  const [paused,setPaused] = useState(false);
  const [reduced,setReduced] = useState(false);
  const [visible,setVisible] = useState(true);
  useEffect(() => { const media=window.matchMedia('(prefers-reduced-motion: reduce)'); const update=()=>setReduced(media.matches); const visibility=()=>setVisible(!document.hidden); update(); visibility(); media.addEventListener('change',update); document.addEventListener('visibilitychange',visibility); return ()=>{media.removeEventListener('change',update);document.removeEventListener('visibilitychange',visibility);}; },[]);
  useEffect(() => { if(paused||reduced||!visible||photos.length<2)return; const timer=window.setTimeout(()=>setActive(index=>(index+1)%photos.length),6000); return ()=>window.clearTimeout(timer); },[active,paused,reduced,visible,photos.length]);
  const move=(direction:number)=>setActive(index=>(index+direction+photos.length)%photos.length);
  return <div className="college-gallery" role="region" aria-label="College photo gallery" aria-roledescription="carousel" onFocusCapture={()=>setPaused(true)} onBlurCapture={event=>{if(!event.currentTarget.contains(event.relatedTarget))setPaused(false);}} onKeyDown={event=>{if(event.key==='ArrowLeft'){event.preventDefault();move(-1);}if(event.key==='ArrowRight'){event.preventDefault();move(1);}}}>
    {photos.map((photo,index)=><div key={photo.src} className={`college-gallery-slide ${active===index?'is-active':''}`} aria-hidden={active!==index} inert={active!==index}><button className="college-gallery-image" onClick={()=>onEnlarge(photo)} aria-label={`Enlarge ${photo.caption}`}><img src={photo.src} alt={photo.caption} loading={index===0?'eager':'lazy'} /></button><div className="college-gallery-caption"><p>{photo.caption}</p><h2>{photo.title}</h2><span>Click the photo to take a closer look</span></div></div>)}
    <button className="college-gallery-arrow is-prev" aria-label="Previous college photo" onPointerDown={event=>{if(event.pointerType==='mouse')event.preventDefault();}} onClick={()=>move(-1)}><span aria-hidden="true">v</span></button><button className="college-gallery-arrow is-next" aria-label="Next college photo" onPointerDown={event=>{if(event.pointerType==='mouse')event.preventDefault();}} onClick={()=>move(1)}><span aria-hidden="true">v</span></button>
    <span className="college-gallery-count" aria-live="off">{active+1} / {photos.length}</span>
  </div>;
}
