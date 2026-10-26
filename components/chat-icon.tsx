import type { ReactNode } from 'react';
export default function ChatIcon({name}:{name:string}){
 const paths:Record<string,ReactNode>={
 dots:<><circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/></>,
 reply:<><path d="m9 5-7 7 7 7m-7-7h12c5 0 8 3 8 8"/></>,
 copy:<><rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V3H3v13h5"/></>,
 trash:<><path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/></>,
 close:<path d="m6 6 12 12M6 18 18 6"/>,
 heart:<path d="M20 5c-3-3-7-1-8 1-1-2-5-4-8-1-5 5 8 15 8 15S25 10 20 5Z"/>,
 thumbsup:<path d="M7 10v11H3V10h4Zm0 0 5-8c2 0 3 2 2 5l-1 3h6c2 0 2 2 2 3l-2 6c0 1-1 2-3 2H7"/>,
 laugh:<><circle cx="12" cy="12" r="9"/><path d="m7 9 2-1 2 1m2 0 2-1 2 1M7 13h10c0 6-10 6-10 0Z"/></>,
 smile:<><circle cx="12" cy="12" r="9"/><path d="M8 14c2 3 6 3 8 0M8 8v1m8-1v1"/></>,
 poll:<><path d="M5 20V10m7 10V4m7 16v-7"/></>,
 arrow:<path d="m7 10 5 5 5-5"/>,
 check:<path d="m4 12 5 5L20 6"/>,
 rocket:<><path d="M12 15 9 12c2-5 6-9 12-9 0 6-4 10-9 12Z"/><circle cx="16" cy="8" r="2"/><path d="m9 12-5 1 1-5 6-1m1 8-1 5 5-1 1-6"/><path className="community-rocket-flame" d="M7 17c-2 0-4 2-4 4 2 0 4-2 4-4Z"/></>,
 };
 return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]||paths.smile}</svg>;
}
