'use client';

import {useCallback,useEffect,useRef,useState} from 'react';
import type {Account} from '@/lib/auth/roles';
import type {CommunityEvent,EventImage,EventInput} from '@/lib/community-events';
import {eventFeed,deleteEvent,setEventSaved,saveEvent} from '@/app/community/event-actions';
import {communityCan} from '@/lib/community-permissions';
import {markCommunityRead} from './use-community-activity';
import s from './community-events.module.css';
import {eventScheduleLabel} from '@/lib/event-schedule';
import {eventHasEnded} from '@/lib/event-expiry';
import EventActionMenu,{EventActionIcon} from './event-action-menu';
import ContentReport from './content-report';
import {useAuthOverlay} from './auth-overlay';

const imageUrl=(id:string)=>`/api/community/posters/${id}`;
const localDate=(value:string)=>{const date=new Date(value);return new Date(date.getTime()-date.getTimezoneOffset()*60000).toISOString().slice(0,16);};

function EventGallery({images,title}:{images:EventImage[];title:string}){
 const [index,setIndex]=useState(0),[expanded,setExpanded]=useState(false),[focused,setFocused]=useState(false),[reduced,setReduced]=useState(true);
 const dialog=useRef<HTMLDialogElement>(null),opener=useRef<HTMLButtonElement>(null);
 const current=Math.min(index,Math.max(0,images.length-1));
 useEffect(()=>{const media=window.matchMedia('(prefers-reduced-motion: reduce)');const update=()=>setReduced(media.matches);update();media.addEventListener('change',update);return()=>media.removeEventListener('change',update);},[]);
 useEffect(()=>{
  if(images.length<2||focused||expanded||reduced)return;
  const timer=setInterval(()=>{if(!document.hidden)setIndex(old=>(old+1)%images.length);},4000);
  return()=>clearInterval(timer);
 },[images.length,focused,expanded,reduced]);
 useEffect(()=>{if(expanded)dialog.current?.showModal();else if(dialog.current?.open)dialog.current.close();},[expanded]);
 if(!images.length)return <div className={s.noImage}><span aria-hidden="true">✦</span><p>A date for your campus calendar</p></div>;
 return <>
  <div className={s.gallery} role="group" aria-label={`${title} images`} onFocusCapture={()=>setFocused(true)} onBlurCapture={event=>{if(!event.currentTarget.contains(event.relatedTarget as Node))setFocused(false);}}>
   <button ref={opener} type="button" className={s.imageButton} aria-label={`Expand image ${current+1} of ${images.length} for ${title}`} onClick={()=>setExpanded(true)}>
    {images.map((image,i)=><img key={image.id} src={imageUrl(image.id)} alt={i===current?image.alt:''} aria-hidden={i!==current} className={i===current?s.activeImage:s.hiddenImage} loading="lazy"/>)}
    <span className={s.expandHint}>⤢ Expand</span>
   </button>
   {images.length>1&&<div className={s.imageControls}><div className={s.dots} aria-label="Choose event image">{images.map((image,i)=><button key={image.id} type="button" aria-label={`Show image ${i+1} of ${images.length} for ${title}`} aria-pressed={i===current} onClick={()=>setIndex(i)}><span/></button>)}</div></div>}
  </div>
  <dialog ref={dialog} className={s.lightbox} aria-label={`${title} expanded image`} onCancel={()=>setExpanded(false)} onClose={()=>{setExpanded(false);opener.current?.focus();}} onKeyDown={event=>{if(event.key==='ArrowRight'){event.preventDefault();setIndex(old=>(old+1)%images.length);}if(event.key==='ArrowLeft'){event.preventDefault();setIndex(old=>(old-1+images.length)%images.length);}}}>
   <div className={s.lightboxHeader}><span>{title} · {current+1} / {images.length}</span><button type="button" className={s.iconButton} aria-label="Close expanded image" onClick={()=>setExpanded(false)} autoFocus>×</button></div>
   <img src={imageUrl(images[current].id)} alt={images[current].alt}/>
   {images.length>1&&<div className={s.lightboxControls}><button type="button" onClick={()=>setIndex(old=>(old-1+images.length)%images.length)}>← Previous</button><button type="button" onClick={()=>setIndex(old=>(old+1)%images.length)}>Next →</button></div>}
  </dialog>
 </>;
}

type Upload={id?:string;file?:File;url:string;alt:string};
function EventEditor({event,onClose,onSaved}:{event:CommunityEvent|null;onClose:()=>void;onSaved:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null),urls=useRef<string[]>([]);
 const [images,setImages]=useState<Upload[]>(()=>event?.images?.map(image=>({...image,url:imageUrl(image.id)}))??[]);
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[progress,setProgress]=useState('');
 const [showTime,setShowTime]=useState(event?.show_time??false);
 const [startValue,setStartValue]=useState(event?localDate(event.starts_at):'');
 const [endValue,setEndValue]=useState(event?localDate(event.ends_at):'');
 useEffect(()=>{dialog.current?.showModal();return()=>{urls.current.forEach(url=>URL.revokeObjectURL(url));};},[]);
 function chooseFiles(files:FileList|null){
  if(!files)return;setError('');
  const selected=Array.from(files);
  if(images.length+selected.length>3){setError('Three images is the maximum. Remove an image to choose another.');return;}
  if(selected.some(file=>!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>2*1024*1024)){setError('Choose JPEG, PNG or WebP images, up to 2 MB each.');return;}
  setImages(old=>[...old,...selected.map(file=>{const url=URL.createObjectURL(file);urls.current.push(url);return {file,url,alt:''};})]);
 }
 async function submit(form:HTMLFormElement){
  if(busy)return;setBusy(true);setError('');
  const data=new FormData(form);
  try{
   const imageIds:string[]=[];
   for(let i=0;i<images.length;i++){
    const image=images[i];let id=image.id;
    if(!id&&image.file){
     setProgress(`Uploading image ${i+1} of ${images.length}…`);
     const response=await fetch('/api/community/posters',{method:'POST',headers:{'Content-Type':image.file.type,'x-poster-alt':encodeURIComponent(image.alt.trim())},body:image.file});
     const result=await response.json();if(!response.ok||!result.id)throw Error(result.error??'Image upload failed. Please retry.');
     id=result.id;setImages(old=>old.map((entry,j)=>j===i?{...entry,id}:entry));
    }
    if(id)imageIds.push(id);
   }
   setProgress('Publishing your event…');
   const input:EventInput={id:event?.id,title:String(data.get('title')),description:String(data.get('description')),organizer:String(data.get('organizer')),venue:String(data.get('venue')),show_time:showTime,starts_at:new Date(showTime?String(data.get('starts_at')):`${startValue.slice(0,10)}T00:00:00`).toISOString(),ends_at:new Date(showTime?String(data.get('ends_at')):`${endValue.slice(0,10)}T23:59:59.999`).toISOString(),registration_url:String(data.get('registration_url')??'').trim(),registration_deadline:null,price:String(data.get('price')??''),audience:String(data.get('audience')) as EventInput['audience'],poster_id:imageIds[0]??null,image_ids:imageIds};
   const result=await saveEvent(input);if(result.error)throw Error(result.error);
   onSaved();
  }catch(reason){setError(reason instanceof Error?reason.message:'Your event could not be published. Please retry.');}
  finally{setBusy(false);setProgress('');}
 }
 return <dialog ref={dialog} className={s.editor} aria-labelledby="event-editor-title" onCancel={e=>{if(busy)e.preventDefault();else onClose();}}>
  <div className={s.editorHeading}><div><h3 id="event-editor-title">{event?'Edit your event':'Give your event a spotlight'}</h3><p>From your campus, to the community.</p></div><button type="button" className={s.iconButton} disabled={busy} aria-label="Close event editor" onClick={onClose}>×</button></div>
  <form onSubmit={e=>{e.preventDefault();void submit(e.currentTarget);}}><fieldset disabled={busy} className={s.fields}>
   <label>Event title <small>(5–500 characters)</small><input name="title" required minLength={5} maxLength={500} defaultValue={event?.title} placeholder="What’s happening on campus?"/></label>
   <div className={s.uploadHeading}><strong>Event images <small>Up to 3 · 2 MB each</small></strong><label className={s.uploadButton}>＋ Add images<input type="file" aria-label="Add event images" accept="image/jpeg,image/png,image/webp" multiple disabled={busy||images.length===3} onChange={e=>{chooseFiles(e.target.files);e.target.value='';}}/></label></div>
   <div className={s.uploadList}>{images.map((image,i)=><div className={s.uploadItem} key={image.url}><img src={image.url} alt={image.alt||`Selected image ${i+1}`}/><label>Image {i+1} description<input value={image.alt} required minLength={5} maxLength={500} placeholder="Describe this image for someone who cannot see it" onChange={e=>setImages(old=>old.map((entry,j)=>j===i?{...entry,alt:e.target.value}:entry))} disabled={Boolean(image.id)}/></label><button type="button" className={s.iconButton} aria-label={`Remove image ${i+1}`} onClick={()=>setImages(old=>old.filter((_,j)=>j!==i))}>×</button></div>)}</div>
   <label>About the event <small>(20–2,000 characters)</small><textarea name="description" required minLength={20} maxLength={2000} rows={5} defaultValue={event?.description} placeholder="Share what’s planned, who it’s for, and what to expect."/></label>
   <label className={s.timeChoice}><input type="checkbox" checked={showTime} onChange={e=>setShowTime(e.target.checked)}/>Do you want to give the event time explicitly?</label>
   <div className={s.formGrid}><label>Starts<input type={showTime?'datetime-local':'date'} name="starts_at" required value={showTime?(startValue.includes('T')?startValue:startValue?`${startValue}T09:00`:''):startValue.slice(0,10)} onChange={e=>setStartValue(e.target.value)}/></label><label>Ends<input type={showTime?'datetime-local':'date'} name="ends_at" required value={showTime?(endValue.includes('T')?endValue:endValue?`${endValue}T17:00`:''):endValue.slice(0,10)} onChange={e=>setEndValue(e.target.value)}/></label><label>Venue<input name="venue" required minLength={3} maxLength={200} defaultValue={event?.venue} placeholder="Campus venue or online"/></label><label>Organized by<input name="organizer" required minLength={3} maxLength={120} defaultValue={event?.organizer} placeholder="Your club, team or department"/></label></div>
   <label>Registration link <small>(optional)</small><input type="url" name="registration_url" maxLength={1000} pattern="https://.*" defaultValue={event?.registration_url} placeholder="https://…"/><small>Have a registration form? Add its HTTPS link to show a “Register here” button.</small></label>
   <div className={s.formGrid}><label>Who can view and register?<select name="audience" defaultValue={event?.audience==='college'?'students':event?.audience??'students'}><option value="students">College students only</option><option value="public">Everyone, including visitors</option></select></label><label>Entry fee <small>(optional)</small><input name="price" maxLength={100} defaultValue={event?.price} placeholder="e.g. Free entry or ₹200"/></label></div>
   <p className={s.formHint}>Your name and college appear on the card. Student-only events and their images are visible to signed-in college students. External registration forms manage their own access.</p>
  </fieldset>{error&&<p className={s.error} role="alert">{error}</p>}<div className={s.formFooter}><span role="status">{progress}</span><button type="submit" className={s.primary} disabled={busy}>{busy?'Publishing…':event?'Save changes':'Publish event'}</button></div></form>
 </dialog>;
}

function EventCard({event,account,onEdit,onRefresh,onNotice}:{event:CommunityEvent;account:Account|null;onEdit:()=>void;onRefresh:()=>Promise<void>;onNotice:(message:string)=>void}){
 const [expanded,setExpanded]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[confirmDelete,setConfirmDelete]=useState(false),[reportOpen,setReportOpen]=useState(false);
 const descriptionDialog=useRef<HTMLDialogElement>(null),deleteDialog=useRef<HTMLDialogElement>(null);
 const openAuth=useAuthOverlay();
 useEffect(()=>{if(confirmDelete)deleteDialog.current?.showModal();else if(deleteDialog.current?.open)deleteDialog.current.close();},[confirmDelete]);
 useEffect(()=>{if(expanded)descriptionDialog.current?.showModal();else if(descriptionDialog.current?.open)descriptionDialog.current.close();},[expanded]);
 const own=event.author_id===account?.id;
 const canRegister=event.status==='published'&&!event.moderation_hidden&&Date.parse(event.ends_at)>Date.now()&&(!event.registration_deadline||Date.parse(event.registration_deadline)>Date.now());
 const images=event.images??(event.poster_id?[{id:event.poster_id,alt:event.poster_alt??event.title}]:[]);
 async function remove(){
  if(busy)return;setBusy(true);setError('');
  try{const result=await deleteEvent(event.id);if(result.error)setError(result.error);else{setConfirmDelete(false);onNotice('Your event was deleted.');await onRefresh();}}catch{setError('The event could not be deleted. Please retry.');}finally{setBusy(false);}
 }
 async function save(){
  if(!account){openAuth('login');return;}if(busy)return;setBusy(true);setError('');
  try{const result=await setEventSaved(event.id,!event.saved);if(result.error)setError(result.error);else{onNotice(event.saved?'Event removed from your saved list.':'Event saved.');await onRefresh();}}catch{setError('The event could not be saved. Please retry.');}finally{setBusy(false);}
 }
 return <article className={s.card} aria-label={event.title}>
  <EventActionMenu title={event.title} own={own} saved={Boolean(event.saved)} busy={busy} canEdit={communityCan(account,'submit-event','events')&&event.status!=='cancelled'} registrationUrl={canRegister&&event.registration_url?event.registration_url:null} onEdit={onEdit} onDelete={()=>{setError('');setConfirmDelete(true);}} onSave={()=>{void save();}} onReport={()=>{if(!account)openAuth('login');else setReportOpen(true);}}/>
  <EventGallery images={images} title={event.title}/>
  <div className={s.cardBody}>
   <button type="button" className={s.saveButton} aria-label={event.saved?'Unsave event':'Save event'} aria-pressed={Boolean(event.saved)} title={event.saved?'Unsave event':'Save event'} disabled={busy} onClick={()=>{void save();}}><EventActionIcon name="save"/></button>
   <header className={s.cardHeader}><span className={s.avatar} aria-hidden="true">{event.author_name.split(' ').map(part=>part[0]).slice(0,2).join('')}</span><div><strong>{event.author_name}</strong><span>{event.college_name||'College student'}</span></div><span className={s.audience}>{event.audience==='public'?'Everyone':'Students only'}</span></header><div className={s.schedule}><span aria-hidden="true">▦</span><time dateTime={event.starts_at}>{eventScheduleLabel(event.starts_at,event.ends_at,event.show_time??false)}</time>{event.status==='cancelled'&&<strong>Cancelled</strong>}</div><h4>{event.title}</h4><p className={s.description}>{expanded||event.description.length<=190?event.description:`${event.description.slice(0,190).trimEnd()}…`}</p>
   <div className={s.cardFooter}><button type="button" className={s.readMore} aria-haspopup="dialog" aria-expanded={expanded} onClick={()=>setExpanded(true)}>Read more</button>{event.registration_url&&(canRegister?<a className={s.register} href={event.registration_url} target="_blank" rel="noopener noreferrer">Register here <span aria-hidden="true">↗</span></a>:<span className={s.closed}>{event.status==='cancelled'?'Event cancelled':'Registration closed'}</span>)}</div>
   <dialog ref={descriptionDialog} className={s.detailsDialog} aria-labelledby={`event-details-${event.id}`} onCancel={()=>setExpanded(false)} onClose={()=>setExpanded(false)}>
    <div className={s.editorHeading}><h3 id={`event-details-${event.id}`}>{event.title}</h3><button type="button" className={s.iconButton} aria-label="Close event details" onClick={()=>setExpanded(false)} autoFocus>×</button></div>
    <p className={s.schedule}>{eventScheduleLabel(event.starts_at,event.ends_at,event.show_time??false)}</p>
    <p className={s.venue}>Shared by {event.author_name} · {event.college_name||'College student'}</p>
    <p className={s.venue}>{event.venue} · {event.organizer}{event.price?` · ${event.price}`:''}</p>
    <p className={s.fullDescription}>{event.description}</p>
   </dialog>
   {error&&!confirmDelete&&<p role="alert" className={s.cardFeedback}>{error}</p>}
   {reportOpen&&<ContentReport kind="event" id={event.id} onClose={()=>setReportOpen(false)}/>}
   <dialog ref={deleteDialog} className={s.detailsDialog} aria-labelledby={`event-delete-${event.id}`} onCancel={e=>{if(busy)e.preventDefault();else setConfirmDelete(false);}} onClose={()=>setConfirmDelete(false)}>
    <div className={s.editorHeading}><h3 id={`event-delete-${event.id}`}>Delete this event?</h3><button type="button" className={s.iconButton} aria-label="Close delete confirmation" disabled={busy} onClick={()=>setConfirmDelete(false)}>×</button></div>
    <p>This removes “{event.title}” from the community and saved lists.</p>
    {error&&<p className={s.error} role="alert">{error}</p>}
    <div className={s.deleteButtons}><button type="button" className={s.keepButton} disabled={busy} autoFocus onClick={()=>setConfirmDelete(false)}>Keep event</button><button type="button" className={s.confirmDelete} disabled={busy} onClick={()=>{void remove();}}>{busy?'Deleting…':'Delete event'}</button></div>
   </dialog>
  </div>
 </article>;
}

export default function CommunityEvents({account,query}:{account:Account|null;query:string}){
 const [events,setEvents]=useState<CommunityEvent[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[editor,setEditor]=useState<CommunityEvent|null|false>(false),[notice,setNotice]=useState(''),[savedOnly,setSavedOnly]=useState(false);
 const version=useRef(0);
 const refresh=useCallback(async()=>{
  const current=++version.current;
  try{const result=await eventFeed();if(current!==version.current)return;if(result.error){setError(result.error);return;}setEvents(result.events);setError('');}catch{if(current===version.current)setError('Events could not load. Please retry.');}finally{if(current===version.current)setLoading(false);}
 },[]);
 useEffect(()=>{void refresh();const resume=()=>{if(!document.hidden)void refresh();};const timer=setInterval(resume,10000);window.addEventListener('cr-community-live',resume);window.addEventListener('focus',resume);window.addEventListener('cr-chat-refresh',resume);document.addEventListener('visibilitychange',resume);return()=>{version.current++;clearInterval(timer);window.removeEventListener('cr-community-live',resume);window.removeEventListener('focus',resume);window.removeEventListener('cr-chat-refresh',resume);document.removeEventListener('visibilitychange',resume);};},[refresh]);
 useEffect(()=>{const read=()=>{if(account&&!query&&!error&&!document.hidden&&events[0])markCommunityRead(account.id,'events',events[0].created_at);};read();document.addEventListener('visibilitychange',read);return()=>document.removeEventListener('visibilitychange',read);},[account,events,query,error]);
 useEffect(()=>{
  const next=events.map(event=>Date.parse(event.ends_at)-Date.now()).filter(delay=>delay>0).sort((a,b)=>a-b)[0];
  if(next===undefined)return;
  const timer=setTimeout(()=>{setEvents(current=>current.filter(event=>!eventHasEnded(event)));void refresh();},Math.min(next+30,2147483647));
  return()=>clearTimeout(timer);
 },[events,refresh]);
 const visible=events.filter(event=>!eventHasEnded(event)&&(!savedOnly||event.saved)&&`${event.title} ${event.description} ${event.author_name} ${event.college_name??''} ${event.venue}`.toLowerCase().includes(query.toLowerCase()));
 return <div className={s.events}>
  <div className={s.intro}><div><h4>Your next campus plan</h4><p>Find your people. Make a day of it.</p></div><div className={s.introActions}>{account&&<button type="button" className={s.savedFilter} aria-pressed={savedOnly} onClick={()=>setSavedOnly(!savedOnly)}>Saved events</button>}{communityCan(account,'submit-event','events')&&<button type="button" className={s.primary} onClick={()=>setEditor(null)}>＋ Create event</button>}</div></div>
  {!communityCan(account,'submit-event','events')&&<p className={s.accessHint}>Events are shared by verified college students. Each creator chooses who can view their event.</p>}
  {notice&&<p className={s.notice} role="status">{notice}</p>}{error&&<p className={s.error} role="alert">{error} <button type="button" onClick={()=>{void refresh();}}>Retry</button></p>}
  {loading?<p role="status" className={s.empty}>Finding campus happenings…</p>:!visible.length?<div className={s.empty}><span aria-hidden="true">✦</span><h4>{query?'No matching events':savedOnly?'Your saved plans will live here.':'The next campus story starts here.'}</h4><p>{query?'Try another event, college or venue.':savedOnly?'Use the three-dot menu on an event to save it.':communityCan(account,'submit-event','events')?'Share a workshop, a fest or a gathering with the community.':'Check back for events shared with your audience.'}</p></div>:<div className={s.grid}>{visible.map(event=><EventCard key={event.id} event={event} account={account} onEdit={()=>setEditor(event)} onRefresh={refresh} onNotice={setNotice}/>)}</div>}
  {editor!==false&&<EventEditor event={editor} onClose={()=>setEditor(false)} onSaved={()=>{setEditor(false);setSavedOnly(false);setNotice('Your event is live. Let the campus plans begin!');void refresh();window.dispatchEvent(new Event('cr-community-live'));}}/>}
 </div>;
}
