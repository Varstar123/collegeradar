'use client';

import { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import type { College } from '@/lib/colleges';

export default function ShortlistPopover({ colleges, saved, onRemove, onView }: {
  colleges: College[]; saved: string[]; onRemove: (id: string) => void; onView: (id: string) => void;
}) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const popover = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const shortlist = colleges.filter(college => saved.includes(college.id));

  function place() {
    if (!trigger.current || !popover.current) return;
    const bounds = trigger.current.getBoundingClientRect();
    const width = Math.min(360, window.innerWidth - 24);
    const below = window.innerHeight - bounds.bottom - 24;
    const above = bounds.top - 24;
    const useAbove = below < 180 && above > below;
    const maxHeight = Math.max(80, Math.min(460, useAbove ? above : below));
    const left = Math.max(12, Math.min(bounds.right - width + 12, window.innerWidth - width - 12));
    Object.assign(popover.current.style, {
      width: `${width}px`, left: `${left}px`,
      top: useAbove ? 'auto' : `${bounds.bottom + 12}px`,
      bottom: useAbove ? `${window.innerHeight - bounds.top + 12}px` : 'auto',
      maxHeight: `${maxHeight}px`, transformOrigin: useAbove ? 'bottom right' : 'top right',
    });
    if (bounds.bottom <= 0 || bounds.top >= window.innerHeight) popover.current.hidePopover();
  }

  useEffect(() => {
    if (!open) return;
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, { passive: true });
    return () => { window.removeEventListener('resize', place); window.removeEventListener('scroll', place); };
  }, [open]);

  const close = () => popover.current?.hidePopover();
  return <>
    <button ref={trigger} type="button" className="outline header-saved" aria-label={`Saved colleges (${saved.length})`} title="Saved colleges" aria-expanded={open} aria-haspopup="dialog" popoverTarget={id} onClick={place}>
      <svg width="19" height="19" viewBox="0 0 24 24" fill={open ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4V3Z" /></svg><span>{saved.length}</span>
    </button>
    <div ref={popover} id={id} popover="auto" className="shortlist-popover" role="dialog" aria-labelledby={`${id}-title`} onToggle={event => setOpen(event.newState === 'open')}>
      <div className="shortlist-popover__heading"><div><span className="shortlist-popover__eyebrow">Your next chapter</span><h2 id={`${id}-title`}>Saved colleges <span>{shortlist.length}</span></h2></div><button type="button" className="shortlist-popover__close" aria-label="Close saved colleges" popoverTarget={id} popoverTargetAction="hide"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg></button></div>
      {shortlist.length ? <ul className="shortlist-popover__list">{shortlist.map(college => <li key={college.id}><div className="shortlist-popover__college"><span className="shortlist-popover__initial" aria-hidden="true">{college.short}</span><div><h3>{college.name}</h3><p>{college.district}</p></div></div><div className="shortlist-popover__actions">{college.id === 'geck' ? <Link href="/colleges/geck" onClick={close}>View college <span aria-hidden="true">↗</span></Link> : <button type="button" onClick={() => { close(); onView(college.id); }}>View college <span aria-hidden="true">↗</span></button>}<button type="button" className="shortlist-popover__remove" aria-label={`Remove ${college.name} from saved colleges`} onClick={() => onRemove(college.id)}>Remove</button></div></li>)}</ul> : <div className="shortlist-popover__empty"><svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4V3Z" /></svg><h3>A little room for possibilities.</h3><p>Save colleges as you explore. Your shortlist will be waiting here.</p><a href="#colleges" onClick={close}>Find your first college <span aria-hidden="true">↗</span></a></div>}
      <p className="shortlist-popover__note">Your shortlist stays in this browser.</p>
    </div>
  </>;
}
