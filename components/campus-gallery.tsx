'use client';
import Image from 'next/image';
import {useRef,useState} from 'react';
import type {CampusPhoto} from '@/lib/college-photos';
import s from './college-profile.module.css';

export default function CampusGallery({photos,name}:{photos:CampusPhoto[];name:string}){
 const dialog=useRef<HTMLDialogElement>(null);
 const [index,setIndex]=useState(0);
 const [failed,setFailed]=useState<string[]>([]);
 const selected=photos[index];
 function open(next:number){setIndex(next);dialog.current?.showModal();}
 function move(direction:number){setIndex(current=>(current+direction+photos.length)%photos.length);}
 if(!photos.length)return <div className={s.photoPending}><span aria-hidden="true">◇</span><div><strong>A closer look at {name}</strong><p>Campus photographs are awaiting source and permission checks. Explore published admission ranks and student feedback below.</p></div></div>;
 return <>
  <div className={s.photos} data-count={Math.min(photos.length,3)} role="region" aria-label={`${name} photographs`}>
   {photos.slice(0,3).map((photo,i)=><button type="button" key={photo.src} className={s.photo} onClick={()=>open(i)} aria-label={`View photograph ${i+1} of ${photos.length}: ${photo.caption}`}>
    {failed.includes(photo.src)?<span className={s.photoUnavailable}>Photograph unavailable</span>:<Image src={photo.src} alt={photo.caption} width={photo.width??1440} height={photo.height??900} sizes={i===0?'(max-width: 650px) 95vw, 65vw':'(max-width: 650px) 48vw, 35vw'} loading={i===0?'eager':'lazy'} onError={()=>setFailed(current=>[...current,photo.src])}/>}
    <span>{i===2&&photos.length>3?`View all ${photos.length} photos`:photo.title}<span aria-hidden="true">↗</span></span>
   </button>)}
  </div>
  <div className={s.gallerySummary}><p>{photos.length} {photos.length===1?'campus photograph':'campus photographs'} · Select a photo to explore</p><button type="button" onClick={()=>open(0)}>View photos <span aria-hidden="true">↗</span></button></div>
  <details className={s.photoCredit}><summary>Photo sources & credits</summary>{photos.map(photo=><p key={photo.src}><a href={photo.source} target="_blank" rel="noopener noreferrer">{photo.title}</a>{photo.credit&&<> · {photo.license?'Photo by':'Published by'} {photo.credit}</>}{photo.license&&<> · <a href={photo.licenseUrl} target="_blank" rel="noopener noreferrer">{photo.license}</a></>}{photo.capturedOn&&<> · {photo.capturedOn}</>}</p>)}</details>
  <dialog className={s.lightbox} ref={dialog} aria-label={`${name} photo gallery`} onKeyDown={event=>{if(event.key==='ArrowLeft'){event.preventDefault();move(-1);}if(event.key==='ArrowRight'){event.preventDefault();move(1);}}}>
   <button className={s.close} type="button" onClick={()=>dialog.current?.close()} aria-label="Close photograph">×</button>
   {selected&&<><img src={selected.src} alt={selected.caption} width={selected.width} height={selected.height}/><div className={s.galleryControls}><button type="button" onClick={()=>move(-1)} disabled={photos.length===1} aria-label="Previous photograph">←</button><p aria-live="polite">{index+1} / {photos.length}</p><button type="button" onClick={()=>move(1)} disabled={photos.length===1} aria-label="Next photograph">→</button></div><p>{selected.caption}</p>{selected.credit&&<p>{selected.license?'Photo by':'Published by'} {selected.credit}{selected.license&&<> · <a href={selected.licenseUrl} target="_blank" rel="noopener noreferrer">{selected.license}</a></>}{selected.capturedOn&&<> · {selected.capturedOn}</>}. {selected.description}</p>}{selected.source&&<a href={selected.source} target="_blank" rel="noopener noreferrer">Photograph source ↗</a>}</>}
  </dialog>
 </>;
}
