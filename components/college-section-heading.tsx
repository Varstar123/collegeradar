import type {ReactNode} from 'react';
import s from './college-profile.module.css';

export type CollegeSectionIcon='admissions'|'cutoffs'|'courses'|'accreditation'|'fees'|'placements'|'recruiters'|'ratings'|'reviews'|'sources';
const icons:Record<CollegeSectionIcon,ReactNode>={
 admissions:<><path d="m3 9 9-5 9 5-9 5-9-5Z"/><path d="M7 12v5c3 3 7 3 10 0v-5M21 9v7"/></>,
 cutoffs:<><path d="M4 4v16h16M8 15l4-5 4 2 4-6"/><path d="M16 6h4v4"/></>,
 courses:<><path d="M12 5v15M3 5c3-1 6-1 9 1 3-2 6-2 9-1v14c-3-1-6-1-9 1-3-2-6-2-9-1V5Z"/></>,
 accreditation:<><path d="m12 3 8 3v6c0 4-4 7-8 9-4-2-8-5-8-9V6l8-3Z"/><path d="m8 12 3 3 5-6"/></>,
 fees:<><rect x="3" y="5" width="18" height="15" rx="3"/><path d="M3 9h18M8 12h7m-7 3h7m-7-3c5 0 5 4 0 4l5 3"/></>,
 placements:<><rect x="3" y="7" width="18" height="14" rx="3"/><path d="M8 7V3h8v4M3 12c6 4 12 4 18 0M10 13h4v4h-4z"/></>,
 recruiters:<><path d="M3 21V9h8v12M11 21V3h10v18M6 12h2m-2 4h2m7-9h2m-2 4h2m-2 4h2M2 21h20"/></>,
 ratings:<><path d="m12 3 3 6 6 1-4.5 4.5 1 6.5-5.5-3-5.5 3 1-6.5L3 10l6-1 3-6Z"/></>,
 reviews:<><path d="M21 14a3 3 0 0 1-3 3H9l-6 4V6a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v8Z"/><path d="M7 8h10M7 12h7"/></>,
 sources:<><path d="M14 3H5v18h14V8l-5-5ZM14 3v5h5M8 12h8M8 16h5"/></>,
};
const tones:Record<CollegeSectionIcon,string>={admissions:'purple',cutoffs:'teal',courses:'olive',accreditation:'purple',fees:'orange',placements:'teal',recruiters:'olive',ratings:'olive',reviews:'orange',sources:'teal'};
export function CollegeSectionSymbol({icon}:{icon:CollegeSectionIcon}){
 return <span className={s.sectionIcon} data-tone={tones[icon]} aria-hidden="true"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{icons[icon]}</svg></span>;
}
export default function CollegeSectionHeading({icon,title,description,compact=false}:{icon:CollegeSectionIcon;title:string;description:string;compact?:boolean}){
 const Tag=compact?'h3':'h2';
 return <div className={`${s.sectionHeading}${compact?` ${s.compactHeading}`:''}`} data-tone={tones[icon]}><CollegeSectionSymbol icon={icon}/><div><Tag>{title}</Tag><p>{description}</p></div></div>;
}
