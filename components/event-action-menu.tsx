'use client';
import {useEffect,useId,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import s from './community-events.module.css';

export function EventActionIcon({name}:{name:'dots'|'edit'|'delete'|'register'|'save'|'report'}){
 const paths={dots:<><circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/></>,edit:<><path d="m15 4 5 5M4 20l5-1L21 7l-5-5L4 14v6Z"/></>,delete:<><path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/></>,register:<><path d="M14 3h7v7m0-7L10 14M10 3H3v18h18v-7"/></>,save:<path d="M6 3h12v18l-6-4-6 4V3Z"/>,report:<><path d="M5 21V3m0 1c5-4 9 4 15 0v10c-6 4-10-4-15 0"/></>};
 return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

export default function EventActionMenu({title,own,saved,busy,canEdit,registrationUrl,onEdit,onDelete,onSave,onReport}:{title:string;own:boolean;saved:boolean;busy:boolean;canEdit:boolean;registrationUrl:string|null;onEdit:()=>void;onDelete:()=>void;onSave:()=>void;onReport:()=>void}){
 const [position,setPosition]=useState<{top:number;left:number}|null>(null);
 const trigger=useRef<HTMLButtonElement>(null),menu=useRef<HTMLDivElement>(null),id=useId();
 const close=(restore=false)=>{setPosition(null);if(restore)trigger.current?.focus();};
 const open=()=>{if(position){close(true);return;}const rect=trigger.current!.getBoundingClientRect(),height=own?108:152;setPosition({left:Math.max(8,Math.min(rect.right-200,window.innerWidth-208)),top:Math.max(8,rect.bottom+height>window.innerHeight-8?rect.top-height:rect.bottom+6)});};
 useEffect(()=>{
  if(!position)return;
  menu.current?.querySelector<HTMLElement>('[role=menuitem]:not(:disabled)')?.focus();
  const outside=(event:PointerEvent)=>{if(!menu.current?.contains(event.target as Node)&&!trigger.current?.contains(event.target as Node))close();};
  const moved=(event:Event)=>{if(!menu.current?.contains(event.target as Node))close();};
  document.addEventListener('pointerdown',outside);window.addEventListener('resize',moved);window.addEventListener('scroll',moved,true);
  return()=>{document.removeEventListener('pointerdown',outside);window.removeEventListener('resize',moved);window.removeEventListener('scroll',moved,true);};
 },[position]);
 return <><button ref={trigger} type="button" className={s.moreButton} aria-label={`Event options for ${title}`} aria-haspopup="menu" aria-expanded={Boolean(position)} aria-controls={position?id:undefined} onClick={open} onKeyDown={event=>{if(event.key==='ArrowDown'){event.preventDefault();open();}}}><EventActionIcon name="dots"/></button>
  {position&&createPortal(<div id={id} ref={menu} className={s.actionMenu} role="menu" aria-label={`Actions for ${title}`} style={position} onKeyDown={event=>{
   const items=Array.from(menu.current?.querySelectorAll<HTMLElement>('[role=menuitem]:not(:disabled)')??[]),index=items.indexOf(document.activeElement as HTMLElement);
   if(event.key==='Escape'){event.preventDefault();close(true);}
   else if(event.key==='Tab')close(true);
   else if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)){event.preventDefault();items[event.key==='Home'?0:event.key==='End'?items.length-1:event.key==='ArrowDown'?(index+1)%items.length:(index-1+items.length)%items.length]?.focus();}
  }}>
   {own?<><button role="menuitem" type="button" className={s.editAction} disabled={busy||!canEdit} onClick={()=>{close();onEdit();}}><EventActionIcon name="edit"/>Edit</button><button role="menuitem" type="button" className={s.deleteAction} disabled={busy} onClick={()=>{close();onDelete();}}><EventActionIcon name="delete"/>Delete</button></>:<>
    {registrationUrl?<a role="menuitem" className={s.registerAction} href={registrationUrl} target="_blank" rel="noopener noreferrer" onClick={()=>close(true)}><EventActionIcon name="register"/>Register now</a>:<button role="menuitem" type="button" disabled title="Registration is unavailable or no link was provided"><EventActionIcon name="register"/>Register now</button>}
    <button role="menuitem" type="button" className={s.saveAction} disabled={busy} onClick={()=>{close(true);onSave();}}><EventActionIcon name="save"/>{saved?'Unsave event':'Save event'}</button>
    <button role="menuitem" type="button" className={s.reportAction} onClick={()=>{close();onReport();}}><EventActionIcon name="report"/>Report event</button>
   </>}
  </div>,document.body)}
 </>;
}
