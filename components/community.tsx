'use client';
import { useState } from 'react';
import Link from 'next/link';
import type { Account } from '@/lib/auth/roles';
import SuggestionBox from './suggestion-box';
import { AuthTrigger } from './auth-overlay';
import CommunityChat from './community-chat';
import { communityPermissions, type CommunitySpace } from '@/lib/community-permissions';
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
export default function Community({account}: {account:Account|null}) {
 const unread = useCommunityActivity(Boolean(account));
 const [space,setSpace] = useState<CommunitySpace>('global');
 const [query,setQuery] = useState('');
 const module = account?.role==='admin'?'admin':account?.college_id && ['student','faculty'].includes(account.role)?'college':'normal';
 const policy = communityPermissions(module,space);
 const canPost = Boolean(account?.email_verified && policy.canPost);
 return <section id="community" className="community-section" aria-labelledby="community-title">
  {account?.test_mode && <p className="auth-test-label">Testing as {account.account_kind}: browser-only messages and ratings.</p>}<p><Link href="/survey/results">Explore verified student ratings</Link>{account?.role === 'student' && <> &middot; <Link href="/survey">Rate your college</Link></>}</p><div className="community-intro"><div><h2 id="community-title">College community</h2><p>Explore freely. Sign in when you want to join the conversation.</p></div>{account ? <Link className="outline" href="/account">{account.display_name}</Link> : <AuthTrigger className="outline">Sign in to chat</AuthTrigger>}</div>
  <div className="community-shell is-expanded"><aside className="community-rail"><nav className="community-spaces" aria-label="Community spaces">{spaces.map(item=><button key={item.id} className={space===item.id?'is-active':''} aria-label={unread[item.id] ? `${item.name}, unread updates` : item.name} aria-current={space===item.id?'page':undefined} onClick={()=>{setSpace(item.id);setQuery('');}}><span className="community-nav-icon"><SpaceIcon space={item.id}/>{unread[item.id] && <span className="community-unread-dot" aria-hidden="true"/>}</span><span><strong>{item.name}</strong></span></button>)}</nav></aside>
   <div className="community-workspace"><div className="community-header"><h3>{spaces.find(item=>item.id===space)?.name}</h3><label className="community-search"><span className="sr-only">{space==='suggestions'?'Search suggestions':'Search messages'}</span><input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder={space==='suggestions'?'Search suggestions':'Search conversations'} /></label></div>
    {space==='suggestions' ? <SuggestionBox account={account} query={query}/> : !policy.canRead ? <div className="community-access-state"><h3>Different campuses. One community.</h3><p>Intercollege brings students and faculty from different colleges together. Sign in with a student or faculty account to join.</p>{!account && <AuthTrigger className="outline">Sign in to join Intercollege</AuthTrigger>}</div> : <CommunityChat key={`${space}:${account?.id||'guest'}`} account={account} space={space} canPost={canPost} query={query} clearSearch={()=>setQuery('')}/>}

   </div></div>
 </section>;
}
