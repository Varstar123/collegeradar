'use client';
import {AccountTrigger,AdminUpdatesTrigger} from './account-panel';
import {CommunityNotices} from './community-moderation';
import AdminAnnouncements from './admin-announcements';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { Account } from '@/lib/auth/roles';
import SuggestionBox from './suggestion-box';
import { AuthTrigger } from './auth-overlay';
import CommunityQuestions from './community-questions';
import CommunityChat from './community-chat';
import CollegeMentions from './college-mentions';
import CommunityEvents from './community-events';
import { communityCan, communityRestricted, type CommunitySpace } from '@/lib/community-permissions';
import {communityCacheKey} from '@/lib/community-cache-key';
import {clearMessageCache} from './community-message-cache';
import { useCommunityActivity } from './use-community-activity';
const spaces: {id:CommunitySpace;name:string}[] = [{id:'global',name:'Global chat'},{id:'intercollege',name:'Intercollege'},{id:'events',name:'Events & posters'},{id:'suggestions',name:'Suggestion box'}];
function SpaceIcon({space}:{space:CommunitySpace}) {
 const paths={
  global:<><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></>,
  intercollege:<><path d="m2 8 10-5 10 5-10 5L2 8ZM6 10v6c3 3 9 3 12 0v-6m4-2v7"/></>,
  events:<><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 11h18m-13 4h2m4 0h2"/></>,
  suggestions:<><path d="M9 18h6m-5 3h4M8 14a6 6 0 1 1 8 0c-1 1-1 2-1 4H9c0-2 0-3-1-4Z"/></>,
 };
 return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[space]}</svg>;
}
export default function Community({account:initialAccount,initialQuestion}: {account:Account|null;initialQuestion?:string}) {
 const [account,setAccount]=useState(initialAccount);
 useEffect(()=>{let active=true,running=false;const refresh=async()=>{if(running||document.hidden)return;running=true;try{const response=await fetch('/api/community/access',{cache:'no-store'});if(response.ok){const next=await response.json();if(active)setAccount(current=>{if(communityCacheKey(current)!==communityCacheKey(next.account)){clearMessageCache();return next.account;}return current;});}}catch{}finally{running=false;}};const timer=setInterval(refresh,15000);window.addEventListener('cr-community-live',refresh);document.addEventListener('visibilitychange',refresh);return()=>{active=false;clearInterval(timer);window.removeEventListener('cr-community-live',refresh);document.removeEventListener('visibilitychange',refresh);};},[]);
 const unread = useCommunityActivity(Boolean(account));
 const [space,setSpace] = useState<CommunitySpace>('global');
 useEffect(()=>{const selected=new URLSearchParams(window.location.search).get('space');if(selected==='global'||selected==='intercollege')setSpace(selected);},[]);
 const [query,setQuery] = useState('');const [globalView,setGlobalView]=useState<'chat'|'questions'>(initialQuestion?'questions':'chat');
 const policy={canRead:communityCan(account,'read',space),canPost:communityCan(account,'post',space)};
 const canPost=policy.canPost;
 return <section id="community" className="community-section" aria-labelledby="community-title">
  {communityRestricted(account,'suspend')?<p role="status">Your Community access is suspended. Public content remains available.</p>:communityRestricted(account,'mute')?<p role="status">Your Community contributions are temporarily muted.</p>:null}{account?.test_mode && <p className="auth-test-label">Testing as {account.account_kind}: browser-only messages and ratings.</p>}{account?.role === 'student' && <p><Link href="/survey">Rate your college</Link></p>}<div className="community-intro"><div><h2 id="community-title">College community</h2><p>Explore freely. Sign in when you want to join the conversation.</p></div>{account?.role==='admin'&&<AdminUpdatesTrigger/>}{!account && <AuthTrigger className="outline">Sign in to chat</AuthTrigger>}</div>
  {account&&<><CommunityNotices key={account.id}/>{account.email_verified&&account.college_id&&['student','faculty'].includes(account.role)&&!account.test_mode&&<CollegeMentions key={communityCacheKey(account)}/>}</>}<AdminAnnouncements/><div className="community-shell is-expanded"><aside className="community-rail"><nav className="community-spaces" aria-label="Community spaces">{spaces.map(item=><button key={item.id} className={space===item.id?'is-active':''} aria-label={unread[item.id] ? `${item.name}, unread updates` : item.name} aria-current={space===item.id?'page':undefined} onClick={()=>{if(space===item.id)window.dispatchEvent(new Event('cr-chat-refresh'));setSpace(item.id);setQuery('');}}><span className="community-nav-icon"><SpaceIcon space={item.id}/>{unread[item.id] && <span className="community-unread-dot" aria-hidden="true"/>}</span><span><strong>{item.name}</strong></span></button>)}</nav>{account && <div className="community-rail-account"><AccountTrigger/></div>}</aside>
   <div className="community-workspace"><div className="community-header"><h3>{spaces.find(item=>item.id===space)?.name}</h3><label className="community-search"><span className="sr-only">{space==='suggestions'?'Search suggestions':space==='events'?'Search events':space==='global'&&globalView==='questions'?'Search questions':'Search messages'}</span><input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder={space==='suggestions'?'Search suggestions':space==='events'?'Search events':'Search conversations'} /></label></div>
    {space==='global'&&<div className="community-view-tabs" role="tablist" aria-label="Global community view"><button role="tab" aria-selected={globalView==='chat'} onClick={()=>setGlobalView('chat')}>Chat</button><button role="tab" aria-selected={globalView==='questions'} onClick={()=>setGlobalView('questions')}>Questions</button></div>}
    {space==='global'&&globalView==='questions'?<CommunityQuestions account={account} query={query} initialId={initialQuestion}/>:space==='suggestions' ? <SuggestionBox account={account} query={query}/> : space==='events'?<CommunityEvents key={communityCacheKey(account)} account={account} query={query}/>: !policy.canRead ? <div className="community-access-state"><h3>Different campuses. One community.</h3><p>Intercollege brings students and faculty from different colleges together. Sign in with a student or faculty account to join.</p>{!account && <AuthTrigger className="outline">Sign in to join Intercollege</AuthTrigger>}</div> : <CommunityChat key={`${space}:${communityCacheKey(account)}`} account={account} space={space} canPost={canPost} query={query} clearSearch={()=>setQuery('')}/>}

   </div></div>
 </section>;
}
