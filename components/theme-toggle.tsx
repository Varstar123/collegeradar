'use client';
import {useLayoutEffect,useSyncExternalStore} from 'react';
import {usePathname} from 'next/navigation';
const key='collegeradar-theme';
function current(){return document.documentElement.dataset.theme==='dark';}
function apply(dark:boolean,pathname=window.location.pathname){document.documentElement.dataset.theme=dark&&/^\/community\/?$/.test(pathname)?'dark':'light';window.dispatchEvent(new Event('collegeradar-theme-change'));}
export function CommunityThemeScope(){
 const pathname=usePathname();
 useLayoutEffect(()=>{let saved;try{saved=localStorage.getItem(key);}catch{}apply(saved==='dark'||(saved!=='light'&&window.matchMedia('(prefers-color-scheme: dark)').matches),pathname);},[pathname]);
 return null;
}
function subscribe(update:()=>void){
 const media=window.matchMedia('(prefers-color-scheme: dark)');
 const system=()=>{try{if(!localStorage.getItem(key))apply(media.matches);}catch{apply(media.matches);}};
 const storage=(event:StorageEvent)=>{if(event.key===key||event.key===null)apply(event.newValue==='dark'||(!event.newValue&&media.matches));};
 window.addEventListener('collegeradar-theme-change',update);window.addEventListener('storage',storage);media.addEventListener('change',system);
 return()=>{window.removeEventListener('collegeradar-theme-change',update);window.removeEventListener('storage',storage);media.removeEventListener('change',system);};
}
export default function ThemeToggle(){
 const dark=useSyncExternalStore(subscribe,current,()=>false);
 const label=dark?'Switch to light theme':'Switch to dark theme';
 return <button type="button" className="theme-toggle" aria-label={label} title={label} aria-pressed={dark} onClick={()=>{try{localStorage.setItem(key,dark?'light':'dark');}catch{}apply(!dark);}}><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><g className="theme-toggle__sun"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></g><path className="theme-toggle__moon" d="M20.5 13.1A8.5 8.5 0 0 1 10.9 3.5a8.5 8.5 0 1 0 9.6 9.6Z"/></svg></button>;
}
