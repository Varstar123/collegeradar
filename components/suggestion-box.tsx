'use client';
import ContentReport from './content-report';
import SuggestionStatusEditor from './suggestion-status-editor';
import {communityCan} from '@/lib/community-permissions';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Account } from '@/lib/auth/roles';
import {defaultSuggestionPrompts,type SuggestionPrompt} from '@/lib/local-admin-types';
import type { Suggestion } from '@/lib/suggestions';
import { createSuggestion, listSuggestions, voteSuggestion } from '@/app/community/suggestions';
import { AuthTrigger } from './auth-overlay';
import { markCommunityRead } from './use-community-activity';
function Thumb({down=false}:{down?:boolean}) {
 return <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={down?{transform:'rotate(180deg)'}:undefined}><path d="M7 10v11H3V10h4Zm0 0 5-8c2 0 3 2 2 5l-1 3h6c2 0 2 2 2 3l-2 6c0 1-1 2-3 2H7"/></svg>;
}
function SparkIcon(){return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m12 3 2.4 6.6L21 12l-6.6 2.4L12 21l-2.4-6.6L3 12l6.6-2.4L12 3Z"/></svg>;}
function IdeaIllustration(){return <svg className="suggestion-illustration" viewBox="0 0 150 135" fill="none" aria-hidden="true"><circle cx="77" cy="67" r="48" fill="#F8DF8E"/><path d="M63 88c0-13-16-17-16-35a28 28 0 0 1 56 0c0 18-16 22-16 35" fill="#FFF9DB" stroke="#85642B" strokeWidth="2.5"/><path d="M62 89h26m-24 7h22m-18 7h14m-11 5h8M75 85V61m-8-6 8 6 8-6" stroke="#85642B" strokeWidth="2.5" strokeLinecap="round"/><path d="m22 33 4-9 4 9 9 4-9 4-4 9-4-9-9-4 9-4Z" fill="#E89F85"/><path d="m120 77 3-7 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z" fill="#648D74"/><path d="m109 21 6-8m9 30 10-2M39 78l-9 5" stroke="#AC8641" strokeWidth="3" strokeLinecap="round"/><circle cx="40" cy="106" r="5" fill="#B0C8AE"/><circle cx="119" cy="110" r="3" fill="#D39EAF"/></svg>;}

export default function SuggestionBox({account,query}:{account:Account|null;query:string}) {
 const [reportId,setReportId]=useState<string|null>(null);
 const [ideaPrompts,setIdeaPrompts]=useState<SuggestionPrompt[]>(defaultSuggestionPrompts);
 useEffect(()=>{let active=true;const update=()=>{void fetch('/api/community/local-content',{cache:'no-store'}).then(async response=>{if(response.ok&&active)setIdeaPrompts((await response.json()).prompts);}).catch(()=>{});};update();const timer=setInterval(update,10000);window.addEventListener('cr-local-admin-changed',update);return()=>{active=false;clearInterval(timer);window.removeEventListener('cr-local-admin-changed',update);};},[]);
 const [ideas,setIdeas]=useState<Suggestion[]>([]);
 useEffect(()=>{
  const markRead=()=>{if(!account||document.hidden||query)return;const newest=ideas.reduce((latest,idea)=>Date.parse(idea.created_at)>Date.parse(latest||'1970-01-01')?idea.created_at:latest,'');if(newest)markCommunityRead(account.id,'suggestions',newest);};
  markRead();document.addEventListener('visibilitychange',markRead);
  return()=>document.removeEventListener('visibilitychange',markRead);
 },[account,ideas,query]);
 const [body,setBody]=useState('');
 const [loading,setLoading]=useState(true);
 const [pending,setPending]=useState(false);
 const [error,setError]=useState('');
 const [notice,setNotice]=useState('');
 const [celebration,setCelebration]=useState<{id:string;vote:number}|null>(null);
 const input=useRef<HTMLTextAreaElement>(null);
 useEffect(()=>{if(!celebration)return;const timer=setTimeout(()=>setCelebration(null),650);return()=>clearTimeout(timer);},[celebration]);
 const sequence=useRef(0);
 const mounted=useRef(false);
 const allowed=communityCan(account,'post','suggestions');
 const refresh=useCallback(async()=>{
  const current=++sequence.current;
  try {const result=await listSuggestions();if(mounted.current && current===sequence.current){setIdeas(result.suggestions);setError(result.error||'');setLoading(false);}}
  catch {if(mounted.current && current===sequence.current){setError('Suggestions could not be loaded. Retrying shortly.');setLoading(false);}}
 },[]);
 useEffect(()=>{mounted.current=true;setIdeas([]);setLoading(true);void refresh();const timer=setInterval(()=>{void refresh();},10000);return()=>{mounted.current=false;sequence.current++;clearInterval(timer);};},[refresh,account?.id]);
 async function submit(event:React.FormEvent){
  event.preventDefault();if(pending || !allowed)return;
  setPending(true);setNotice('');setError('');
  try {const result=await createSuggestion(body);if(result.error)setError(result.error);else{setBody('');await refresh();setNotice('Your idea is on the board. Let the votes roll in!');}}
  catch {setError('Your idea could not be posted. Please try again.');}finally{setPending(false);}
 }
 async function vote(idea:Suggestion,value:number){
  if(pending || !allowed)return;setPending(true);setNotice('');setError('');
  const next=idea.my_vote===value?0:value;
  try {const result=await voteSuggestion(idea.id,next);if(result.error)setError(result.error);else{await refresh();if(next)setCelebration({id:idea.id,vote:next});setNotice(next===0?'Vote removed.':'Vote saved. Suggestions are ranked by net votes.');}}
  catch {setError('Your vote could not be saved. Please try again.');}finally{setPending(false);}
 }
 const visible=ideas.filter(idea=>`${idea.body} ${idea.author_name}`.toLowerCase().includes(query.toLowerCase()));
 return <div className="suggestion-box">{reportId&&<ContentReport kind="suggestion" id={reportId} onClose={()=>setReportId(null)}/>}
  <div className="suggestion-overview">
  <div className="suggestion-intro suggestion-playful-intro"><div><h4>Suggest an improvement</h4><p>Share an improvement or vote on suggestions.</p><span className="suggestion-board-count">{ideas.length ? `${ideas.length} ${ideas.length===1?'idea':'ideas'} on the board` : 'No suggestions yet'}</span></div><IdeaIllustration/></div>
  <div className="suggestion-ranking-note"><span><SparkIcon/>Your votes set the order</span><small>Thumbs up minus thumbs down. One vote each. Tap again to undo.</small></div>
  {account?.test_mode && <p className="auth-test-label">Local testing: suggestions and votes are shared between test accounts on this computer.</p>}
  {allowed ? <form className="suggestion-form" onSubmit={submit}><label htmlFor="site-suggestion"><SparkIcon/>What should we build next?</label>{!body.trim() && <div className="suggestion-prompts" aria-label="Idea starters">{ideaPrompts.map(prompt=><button key={prompt.label} type="button" onClick={()=>{setBody(prompt.text);input.current?.focus();}}>{prompt.label}<span aria-hidden="true">+</span></button>)}</div>}<div className="suggestion-compose-row"><textarea ref={input} id="site-suggestion" value={body} onChange={event=>setBody(event.target.value)} minLength={5} maxLength={2000} required rows={2} placeholder="What would make CollegeRadar more useful?"/><button className="community-primary" disabled={pending || body.trim().length<5}>{pending?'Posting...':<><span>Launch idea</span><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m3 3 19 9-19 9 4-9-4-9Zm4 9h15"/></svg></>}</button></div></form> : <div className="suggestion-guest"><p>Everyone can read suggestions. Sign in to share an idea or vote.</p><AuthTrigger className="outline">Sign in to contribute</AuthTrigger></div>}
  </div>
  {error && <p className="auth-error" role="alert">{error}</p>}
  <div className="suggestion-feedback" role="status">{notice && <><SparkIcon/><span>{notice}</span></>}</div>
  <div className="suggestion-list" aria-label="Suggestions ranked by net votes" aria-busy={loading}>
   {loading && <p>Loading suggestions...</p>}
   {!loading && !visible.length && <div className="suggestion-empty"><SparkIcon/><h4>{query?'No ideas match just yet.':'No suggestions yet'}</h4><p>{query?'Try a different word to find your idea.':'A better filter? A handy reminder? Put your first idea on the board.'}</p></div>}
   {visible.map(idea=><article className={`suggestion-card suggestion-tone-${idea.id.charCodeAt(0)%3}`} key={idea.id}><div className="suggestion-card-heading"><span className="suggestion-rank">#{ideas.findIndex(item=>item.id===idea.id)+1}</span>{idea.score>0 && idea.score===ideas[0]?.score && <span className="suggestion-top-pick"><SparkIcon/>Top voted</span>}</div><div className="suggestion-meta"><strong>{idea.author_name}</strong><time dateTime={idea.created_at}>{new Date(idea.created_at).toLocaleDateString()}</time></div><p>{idea.body}</p><span className="evidence-tag">{(idea.status??'submitted').replace('-',' ')}</span>{idea.admin_reply&&<blockquote><strong>Admin response</strong><p>{idea.admin_reply}</p></blockquote>}{account?.role==='admin'&&<SuggestionStatusEditor idea={idea} onSaved={()=>{void refresh();}}/>}{account?.email_verified&&<button className="text-button" onClick={()=>setReportId(idea.id)}>Report suggestion</button>}<div className="suggestion-votes"><div role="group" aria-label={`Vote on suggestion by ${idea.author_name}`}><button type="button" className={`suggestion-up ${celebration?.id===idea.id && celebration.vote===1?'is-celebrating':''}`} aria-label={`Thumbs up: ${idea.upvotes} votes`} aria-pressed={idea.my_vote===1} disabled={!allowed || pending} onClick={()=>{void vote(idea,1);}}><span className="suggestion-thumb"><Thumb/></span><span>{idea.upvotes}</span></button><button type="button" className={`suggestion-down ${celebration?.id===idea.id && celebration.vote===-1?'is-celebrating':''}`} aria-label={`Thumbs down: ${idea.downvotes} votes`} aria-pressed={idea.my_vote===-1} disabled={!allowed || pending} onClick={()=>{void vote(idea,-1);}}><span className="suggestion-thumb"><Thumb down/></span><span>{idea.downvotes}</span></button></div><span className={`suggestion-score ${idea.score>0?'is-positive':''}`}>{idea.score>0?'+':''}{idea.score} net votes</span></div></article>)}
  </div>
 </div>;
}
