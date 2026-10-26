'use client';
import { useEffect, useId, useRef, useState } from 'react';
import collegeNames from '@/lib/college-names.json';
import directory from '@/lib/colleges.json';

const normalize = (value: string) => value.toLowerCase().replace(/\bgovt\.?/g, 'government').replace(/\bengg\.?/g, 'engineering').replace(/[^a-z0-9]+/g, ' ').trim();
const colleges = collegeNames.map(name => {
 const match = directory.find(college => normalize(college.name) === normalize(name));
 return { name: match?.name || name, search: normalize(`${name} ${match?.short || ''} ${match?.district || ''}`) };
});
export default function CollegeAutocomplete() {
 const id = useId();
 const [value, setValue] = useState('');
 const [open, setOpen] = useState(false);
 const [active, setActive] = useState(-1);
 const list = useRef<HTMLUListElement>(null);
 const query = normalize(value);
 const results = colleges.filter(college => query.split(' ').every(word => college.search.includes(word))).slice(0, 8);
 const expanded = open && query.length > 0;
 useEffect(() => { if (active >= 0) list.current?.children[active]?.scrollIntoView({ block: 'nearest' }); }, [active]);
 function choose(name: string) { setValue(name); setOpen(false); setActive(-1); }
 return <div className="auth-college-autocomplete" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) { setOpen(false); setActive(-1); } }}>
  <label htmlFor={`${id}-input`}>College name</label>
  <div className="auth-input-wrap"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m2 8 10-5 10 5-10 5L2 8ZM6 10v6c3 3 9 3 12 0v-6m4-2v7"/></svg>
   <input id={`${id}-input`} name="requested_college" role="combobox" aria-autocomplete="list" aria-expanded={expanded} aria-controls={`${id}-list`} aria-activedescendant={expanded && active >= 0 ? `${id}-option-${active}` : undefined} autoComplete="off" required maxLength={160} placeholder="Start typing your college name" value={value} onChange={event => { setValue(event.target.value); setOpen(true); setActive(-1); }} onFocus={() => setOpen(true)} onKeyDown={event => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
     event.preventDefault(); setOpen(true);
     if (results.length) setActive(index => event.key === 'ArrowDown' ? (index + 1) % results.length : index <= 0 ? results.length - 1 : index - 1);
    } else if (event.key === 'Enter' && expanded && active >= 0) {
     event.preventDefault(); choose(results[active].name);
    } else if (event.key === 'Escape' && expanded) {
     event.preventDefault(); event.stopPropagation(); setOpen(false); setActive(-1);
    } else if (event.key === 'Tab') { setOpen(false); setActive(-1); }
   }}/>
  </div>
  <ul id={`${id}-list`} className="auth-college-suggestions" role="listbox" aria-label="Matching colleges" hidden={!expanded || !results.length} ref={list}>{results.map((college,index) => <li id={`${id}-option-${index}`} key={college.name} role="option" aria-selected={active === index} className={active === index ? 'is-active' : ''} onMouseDown={event => event.preventDefault()} onMouseEnter={() => setActive(index)} onClick={() => choose(college.name)}><span>{college.name}</span><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></li>)}</ul>
  {expanded && !results.length && <p className="auth-college-no-results" role="status">No matching college. You can keep the name you entered.</p>}
  <span className="sr-only" role="status" aria-live="polite">{expanded && results.length ? `${results.length} suggestions. Use the up and down arrow keys to choose, then press Enter.` : ''}</span>
 </div>;
}
