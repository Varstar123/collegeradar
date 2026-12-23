'use client';
import {createContext,useCallback,useContext,useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import LogoutButton from './logout-button';
import StudentSurvey from './student-survey';
import {loadSurvey} from '@/app/survey/actions';
import {saveProfilePhoto} from '@/app/auth/profile-actions';
import styles from './account-panel.module.css';
import dynamic from 'next/dynamic';
import type {AdminSection} from '@/lib/local-admin-types';
const AdminWorkspace=dynamic(()=>import('./admin-workspace'),{loading:()=> <p role="status">Opening admin tools…</p>});
type AccountView='profile'|'survey'|`admin-${AdminSection}`;

type Profile={name:string;role:string;kind:string;college:string|null;email:string;verified:boolean;photo:string|null;local?:boolean};
const AccountContext=createContext<(view?:AccountView)=>void>(()=>{});
export function AdminUpdatesTrigger(){const open=useContext(AccountContext);return <button type="button" className="outline community-admin-entry" onClick={()=>open('admin-updates')}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="m3 9 17-5v16L3 15ZM5 16l2 6h4l-2-5M20 9h3m-3 6h3"/></svg>Admin updates</button>;}
export function AccountTrigger(){
 const show=useContext(AccountContext);
 return <button type="button" className={styles.trigger} onClick={()=>show()} aria-label="Open your profile" aria-haspopup="dialog"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 22v-2a8 8 0 0 1 16 0v2"/></svg></button>;
}
async function preparePhoto(file:File){
 if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('Choose a JPG, PNG or WebP photo.');
 if(file.size>8*1024*1024)throw Error('Choose a photo smaller than 8 MB.');
 const bitmap=await createImageBitmap(file);
 try{
  const canvas=document.createElement('canvas');canvas.width=320;canvas.height=320;
  const ctx=canvas.getContext('2d');if(!ctx)throw Error('Your browser could not prepare the image.');
  const size=Math.min(bitmap.width,bitmap.height);
  ctx.drawImage(bitmap,(bitmap.width-size)/2,(bitmap.height-size)/2,size,size,0,0,320,320);
  return canvas.toDataURL('image/webp',.8);
 }finally{bitmap.close();}
}
export default function AccountPanel({children}:{children:React.ReactNode}){
 const [view,setView]=useState<AccountView>('profile');
 const [survey,setSurvey]=useState<{college?:string;ratings?:Record<string,number>;error?:string}|null>(null);
 const [open,setOpen]=useState(false);const [closing,setClosing]=useState(false);
 const [profile,setProfile]=useState<Profile|null>(null);const [loading,setLoading]=useState(false);
 const [error,setError]=useState('');const [saving,setSaving]=useState(false);const [saved,setSaved]=useState('');
 const dialog=useRef<HTMLDialogElement>(null);const input=useRef<HTMLInputElement>(null);const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const show=useCallback((nextView:AccountView='profile')=>{setView(nextView);if(timer.current)clearTimeout(timer.current);setClosing(false);setOpen(true);},[]);
 const close=useCallback(()=>{
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){setOpen(false);return;}
  setClosing(true);timer.current=setTimeout(()=>{setOpen(false);setClosing(false);},200);
 },[]);
 useEffect(()=>()=>{if(timer.current)clearTimeout(timer.current);},[]);
 useEffect(()=>{
  const url=new URL(window.location.href);
  if(['open','survey','admin-colleges','admin-moderation','admin-questions','admin-updates'].includes(url.searchParams.get('profile')||'')){show(url.searchParams.get('profile')==='open'?'profile':url.searchParams.get('profile') as AccountView);url.searchParams.delete('profile');window.history.replaceState(null,'',url);}
 },[show]);
 useEffect(()=>{
  const handle=(event:MouseEvent)=>{
   if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
   const anchor=(event.target as Element).closest<HTMLAnchorElement>('a[href]');
   if(!anchor||anchor.target==='_blank')return;
   const url=new URL(anchor.href,window.location.href);
   if(url.origin!==window.location.origin||url.pathname!=='/survey')return;
   event.preventDefault();show('survey');
  };
  document.addEventListener('click',handle,true);return()=>document.removeEventListener('click',handle,true);
 },[show]);
 useEffect(()=>{
  if(!open||view!=='survey')return;
  let active=true;setSurvey(null);
  loadSurvey().then(result=>{if(active)setSurvey(result);}).catch(()=>{if(active)setSurvey({error:'Your survey could not load. Please try again.'});});
  return()=>{active=false;};
 },[open,view]);
 useEffect(()=>{
  if(!open)return;
  const controller=new AbortController();const element=dialog.current;const overflow=document.body.style.overflow;
  element?.showModal();document.body.style.overflow='hidden';setLoading(true);setError('');setSaved('');setProfile(null);
  fetch('/api/account',{cache:'no-store',signal:controller.signal}).then(async response=>{
   if(!response.ok)throw Error(response.status===401?'Your session has ended. Sign in again.':'Your profile could not load. Close this panel and try again.');
   setProfile(await response.json());
  }).catch(error=>{if(!controller.signal.aborted)setError(error.message);}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});
  return()=>{controller.abort();element?.close();document.body.style.overflow=overflow;};
 },[open]);
 async function updatePhoto(file?:File){
  if(saving)return;setSaving(true);setError('');setSaved('');
  try{const photo=file?await preparePhoto(file):null;const result=await saveProfilePhoto(photo);if(result.error)throw Error(result.error);setProfile(value=>value?{...value,photo}:value);setSaved(file?'Profile photo updated.':'Profile photo removed.');}
  catch(error){setError(error instanceof Error?error.message:'Could not save your photo. Try again.');}
  finally{setSaving(false);if(input.current)input.current.value='';}
 }
 return <AccountContext.Provider value={show}>{children}<dialog ref={dialog} className={styles.panel} data-survey={view==='survey'} data-admin={view.startsWith('admin-')} data-closing={closing} aria-labelledby="profile-title" onCancel={event=>{event.preventDefault();close();}} onClick={event=>{if(event.target===event.currentTarget){const rect=event.currentTarget.getBoundingClientRect();if(event.clientX>rect.right||event.clientY>rect.bottom||event.clientY<rect.top)close();}}}>
  <div className={styles.heading}><h2 id="profile-title">{view.startsWith('admin-')?'Admin workspace':view==='survey'?'Rate your college':'Your corner'}</h2><button type="button" onClick={close} className={styles.close} aria-label="Close profile">×</button></div>
  {view.startsWith('admin-')?<><button type="button" className={styles.back} onClick={()=>setView('profile')}>Back to profile</button>{loading?<p role="status">Checking admin access...</p>:profile?.role==='admin'?<AdminWorkspace section={view.slice(6) as AdminSection} onSectionChange={section=>setView(`admin-${section}`)}/>:<p role="alert">Administrator access required.</p>}</>:view==='survey'?<><button type="button" className={styles.back} onClick={()=>setView('profile')}>Back to profile</button>{!survey?<p role="status">Getting your survey ready...</p>:survey.error?<p role="alert" className={styles.error}>{survey.error}</p>:survey.college&&<><h3 className={styles.surveyCollege}>{survey.college}</h3><StudentSurvey college={survey.college} initial={survey.ratings||{}} onDone={()=>setView('profile')}/></>}</>:loading?<p className={styles.loading} role="status">Getting your profile ready…</p>:profile&&<>
   <div className={styles.identity}><div className={styles.avatar}>{profile.photo?<img src={profile.photo} alt="Your profile" width="104" height="104"/>:<span aria-hidden="true">{profile.name.trim().split(/\s+/).slice(0,2).map(part=>part[0]).join('')}</span>}<button type="button" onClick={()=>input.current?.click()} disabled={saving} aria-label="Change profile photo"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M4 6h4l2-3h4l2 3h4v15H4Z"/><circle cx="12" cy="13" r="4"/></svg></button></div><input ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={event=>{const file=event.target.files?.[0];if(file)void updatePhoto(file);}}/>
   <h3>{profile.name}</h3><span className={styles.role}>{profile.role==='member'?profile.kind.replaceAll('_',' '):profile.role}</span>
   <button type="button" className={styles.photoLink} disabled={saving} onClick={()=>input.current?.click()}>{saving?'Saving photo…':'Change photo'}</button>{profile.photo&&<button type="button" className={styles.photoLink} disabled={saving} onClick={()=>void updatePhoto()}>Remove photo</button>}</div>
   <dl className={styles.details}>{['student','faculty','alumni'].includes(profile.kind)&&<div><dt>College</dt><dd>{profile.college||'No college linked yet'}</dd></div>}<div><dt>Email</dt><dd>{profile.email}<span className={styles.verified}>{profile.verified?'✓ Email verified':'Email not verified'}</span></dd></div><div><dt>Community access</dt><dd>{['student','faculty','admin'].includes(profile.role)?'General, college & intercollege conversations':'General conversations'}</dd></div></dl>
   <nav className={styles.links} aria-label="Account shortcuts" onClick={event=>{if((event.target as Element).closest('a'))close();}}><Link href="/community">Open community <span aria-hidden="true">↗</span></Link>{profile.role==='student'&&<button type="button" onClick={()=>setView('survey')}>Rate your college <span aria-hidden="true">&rarr;</span></button>}{profile.role==='admin'&&(<><button type="button" onClick={()=>setView('admin-colleges')}>Colleges &amp; details <span aria-hidden="true">&#8594;</span></button><button type="button" onClick={()=>setView('admin-moderation')}>Students &amp; messages <span aria-hidden="true">&#8594;</span></button><button type="button" onClick={()=>setView('admin-questions')}>Suggestion prompts <span aria-hidden="true">&#8594;</span></button>{!profile.local&&<Link href="/admin">Manage account roles</Link>}</>)}</nav>
   <div className={styles.logout}><LogoutButton/></div>
  </>}
  {saved&&<p className={styles.feedback} role="status">{saved}</p>}{error&&<p className={styles.error} role="alert">{error}</p>}
 </dialog></AccountContext.Provider>;
}
