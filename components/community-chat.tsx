'use client';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import Link from 'next/link';
import collegeDirectory from '@/lib/cee-directory.json';
import type { Account } from '@/lib/auth/roles';
import { type ChatMessage, type ReactionType } from '@/lib/chat';
import { sendMessage, deleteCommunityMessage, reactToMessage, voteInPoll, findChatMessage } from '@/app/community/actions';
import {communityCacheKey} from '@/lib/community-cache-key';
import {cachedMessages,loadMessages} from './community-message-cache';
import { AuthTrigger } from './auth-overlay';
import ContentReport from './content-report';
import ChatIcon from './chat-icon';
import ChatLoading from './chat-loading';
import { useChatSound } from './use-chat-sound';
import ChatMessageMenu from './chat-message-menu';
import { markCommunityRead } from './use-community-activity';
import {communityCan, type CommunitySpace } from '@/lib/community-permissions';
function dayLabel(date:string){const value=new Date(date);const today=new Date();if(value.toDateString()===today.toDateString())return 'Today';today.setDate(today.getDate()-1);if(value.toDateString()===today.toDateString())return 'Yesterday';return value.toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'});}
export default function CommunityChat({account,space,canPost,query,clearSearch,topicId,topicRootId,acceptedId,onChooseHelpful}:{account:Account|null;space:string;canPost:boolean;query:string;clearSearch:()=>void;topicId?:string;topicRootId?:string;acceptedId?:string|null;onChooseHelpful?:(id:string)=>void}){
 const [mentionedColleges,setMentionedColleges]=useState<string[]>([]);
 const [reportId,setReportId]=useState<string|null>(null);
 const cacheKey=communityCacheKey(account)+(topicId?`:${topicId}`:'');
 const {play:playSound}=useChatSound();
 const soundBaseline=useRef<{scope:string;ids:Set<string>;newest:string}|null>(null);
 const [messages,setMessages]=useState<ChatMessage[]>([]);const [text,setText]=useState('');const [reply,setReply]=useState<ChatMessage|null>(null);
 const [error,setError]=useState('');const [notice,setNotice]=useState('');const [pending,setPending]=useState(false);const [loading,setLoading]=useState(true);const [emojiOpen,setEmojiOpen]=useState(false);const [unread,setUnread]=useState(false);const [jumpId,setJumpId]=useState<string|null>(null);const [deleteTarget,setDeleteTarget]=useState<ChatMessage|null>(null);
 const [reactionPulse,setReactionPulse]=useState<{id:string;reaction:ReactionType}|null>(null);
 const [votePulse,setVotePulse]=useState<string|null>(null);
 useLayoutEffect(()=>{const cached=cachedMessages(cacheKey,space);if(cached){setMessages(cached.messages);setLoading(false);}},[cacheKey,space]);
 useEffect(()=>{if(!reactionPulse)return;const timer=setTimeout(()=>setReactionPulse(null),650);return()=>clearTimeout(timer);},[reactionPulse]);
 useEffect(()=>{if(!votePulse)return;const timer=setTimeout(()=>setVotePulse(null),550);return()=>clearTimeout(timer);},[votePulse]);
 const input=useRef<HTMLTextAreaElement>(null);const feed=useRef<HTMLDivElement>(null);const nodes=useRef(new Map<string,HTMLElement>());const pollDialog=useRef<HTMLDialogElement>(null);const deleteDialog=useRef<HTMLDialogElement>(null);
 const alive=useRef(true);const sequence=useRef(0);const pinned=useRef(true);const scrollBottom=useRef(true);const latest=useRef('');const first=useRef(true);const history=useRef(new Map<string,ChatMessage>());const emojiArea=useRef<HTMLDivElement>(null);
 useEffect(()=>{if(!notice)return;const timer=setTimeout(()=>setNotice(''),2800);return()=>clearTimeout(timer);},[notice]);
 const refresh=useCallback(async(force=true)=>{
  const current=++sequence.current;
  try{const result=await loadMessages(cacheKey,space,force,topicId);if(!alive.current||current!==sequence.current)return;
   if(!result.error){
    const scope=`${cacheKey}:${space}`;
    const previous=soundBaseline.current;
    if(previous?.scope===scope&&result.messages.some(message=>!previous.ids.has(message.id)&&message.created_at>=previous.newest&&message.author_id!==account?.id))playSound();
    soundBaseline.current={scope,ids:new Set(result.messages.map(message=>message.id)),newest:result.messages.at(-1)?.created_at||previous?.newest||''};
   }
   const earlier=Array.from(history.current.keys()).filter(id=>!result.messages.some(m=>m.id===id));
   if(earlier.length){const originals=await Promise.all(earlier.map(id=>findChatMessage(id,space)));if(!alive.current||current!==sequence.current)return;originals.forEach((original,i)=>{if(original.message){history.current.set(original.message.id,original.message);result.messages.push(original.message);}else if(!original.error){history.current.delete(earlier[i]);}});result.messages.sort((a,b)=>a.created_at.localeCompare(b.created_at));}
   const newest=result.messages.at(-1)?.created_at||'';if(newest>latest.current && !first.current && !pinned.current)setUnread(true);
   latest.current=newest;first.current=false;scrollBottom.current=pinned.current;setMessages(result.messages);setError(result.error||'');setLoading(false);
  }catch{if(alive.current&&current===sequence.current){setLoading(false);setError('Could not refresh messages. Please try again.');}}
 },[space,cacheKey,topicId,account?.id,playSound]);
 useEffect(()=>{
  alive.current=true;
  // Cached history paints immediately, but opening a room always checks the server.
  void refresh();
  const update=()=>{void refresh();};
  const resume=()=>{if(!document.hidden)update();};
  window.addEventListener('cr-community-live',update);
  window.addEventListener('cr-chat-refresh',update);
  window.addEventListener('focus',resume);
  document.addEventListener('visibilitychange',resume);
  const timer=setInterval(update,10000);
  return()=>{alive.current=false;sequence.current++;clearInterval(timer);window.removeEventListener('cr-community-live',update);window.removeEventListener('cr-chat-refresh',update);window.removeEventListener('focus',resume);document.removeEventListener('visibilitychange',resume);};
 },[refresh]);
 useLayoutEffect(()=>{if(scrollBottom.current&&!query){const element=feed.current;if(element)element.scrollTop=element.scrollHeight;scrollBottom.current=false;setUnread(false);}},[messages,query]);
 useEffect(()=>{
  const markRead=()=>{const newest=messages.at(-1)?.created_at;if(account&&!document.hidden&&!query&&!error&&pinned.current&&newest)markCommunityRead(account.id,space as CommunitySpace,newest);};
  markRead();document.addEventListener('visibilitychange',markRead);
  return()=>document.removeEventListener('visibilitychange',markRead);
 },[account,messages,space,query,error,unread]);
 useLayoutEffect(()=>{const field=input.current;if(field){field.style.height='auto';field.style.height=`${Math.min(field.scrollHeight,140)}px`;}},[text,reply]);
 useLayoutEffect(()=>{
  if(!jumpId||query)return;const node=nodes.current.get(jumpId);const container=feed.current;if(!node||!container)return;
  pinned.current=false;scrollBottom.current=false;container.scrollTo({top:container.scrollTop+node.getBoundingClientRect().top-container.getBoundingClientRect().top-40,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});node.focus({preventScroll:true});
  if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)node.animate([{backgroundColor:'#e9eed9'},{backgroundColor:'transparent'}],{duration:1300,easing:'ease-out'});
  setJumpId(null);
 },[jumpId,query,messages]);
 useEffect(()=>{if(deleteTarget)deleteDialog.current?.showModal();},[deleteTarget]);
 useEffect(()=>{
  if(!emojiOpen)return;const outside=(event:PointerEvent)=>{if(!emojiArea.current?.contains(event.target as Node))setEmojiOpen(false);};const escape=(event:KeyboardEvent)=>{if(event.key==='Escape'){setEmojiOpen(false);input.current?.focus();}};
  document.addEventListener('pointerdown',outside);document.addEventListener('keydown',escape);return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape);};
 },[emojiOpen]);
 async function post(body:string,options:string[]|null=null){
  if(pending||!canPost||!body.trim())return false;setPending(true);setError('');
  try{const result=await sendMessage(space,body,reply?.id||topicRootId||null,options,mentionedColleges);if(result.error){setError(result.error);return false;}
   pinned.current=true;scrollBottom.current=true;setText('');setMentionedColleges([]);setReply(null);setEmojiOpen(false);await refresh();setNotice(options?'Poll posted.':'Message sent.');input.current?.focus();return true;
  }catch{setError('Connection interrupted. Your message is still here; please try again.');return false;}finally{setPending(false);}
 }
 async function react(message:ChatMessage,reaction:ReactionType){
  if(pending||!account?.email_verified)return;setPending(true);
  try{const enabled=!message.reactions?.some(r=>r.reaction===reaction&&r.mine);const result=await reactToMessage(message.id,reaction,enabled);if(result.error)setError(result.error);else{await refresh();if(enabled)setReactionPulse({id:message.id,reaction});setNotice('Reaction updated.');}}
  catch{setError('Could not save your reaction. Please try again.');}finally{setPending(false);}
 }
 async function vote(message:ChatMessage,option:number){
  if(pending||!account?.email_verified)return;setPending(true);
  try{const result=await voteInPoll(message.id,message.votes?.some(v=>v.option===option&&v.mine)?-1:option);if(result.error)setError(result.error);else{await refresh();setVotePulse(`${message.id}:${option}`);setNotice('Poll vote updated.');}}
  catch{setError('Could not save your vote. Please try again.');}finally{setPending(false);}
 }
 async function jump(id:string){
  pinned.current=false;scrollBottom.current=false;clearSearch();
  if(!messages.some(m=>m.id===id)){try{const result=await findChatMessage(id,space);if(!result.message){setNotice('The original message is no longer available.');return;}if(history.current.size>=5)history.current.delete(history.current.keys().next().value!);history.current.set(id,result.message);setMessages(old=>[result.message!,...old].sort((a,b)=>a.created_at.localeCompare(b.created_at)));}catch{setNotice('Could not find the original message.');return;}}
  setJumpId(id);
 }
 useEffect(()=>{const open=(event:Event)=>{const detail=(event as CustomEvent<{id:string;space:string}>).detail;if(detail.space===space)void jump(detail.id);};window.addEventListener('cr-open-mention',open);return()=>window.removeEventListener('cr-open-mention',open);});
 useEffect(()=>{const params=new URLSearchParams(window.location.search);const id=params.get('message');if(params.get('space')===space&&id&&!loading)void jump(id);},[space,loading]);
 async function remove(){
  if(!deleteTarget||pending)return;setPending(true);
  try{const result=await deleteCommunityMessage(deleteTarget.id);if(result.error)setError(result.error);else{if(reply?.id===deleteTarget.id)setReply(null);deleteDialog.current?.close();setDeleteTarget(null);await refresh();setNotice('Your message was deleted.');input.current?.focus();}}
  catch{setError('Could not delete your message. Please try again.');}finally{setPending(false);}
 }
 const visible=messages.filter(m=>`${m.author_name} ${m.body}`.toLowerCase().includes(query.toLowerCase()));
 return <div className="chat-panel">
  <div ref={feed} className="community-feed chat-feed" role="region" aria-label="Chat messages" tabIndex={0} aria-busy={loading} onScroll={()=>{const element=feed.current!;pinned.current=element.scrollHeight-element.scrollTop-element.clientHeight<80;if(pinned.current)setUnread(false);}}>
   {loading && <ChatLoading/>}
   {!loading&&!visible.length && <div className="chat-empty"><ChatIcon name="reply"/><h4>{query?'No messages found':'A conversation starts with hello.'}</h4><p>{query?'Try another search.':'Ask a question, share an experience, or say hello to the community.'}</p></div>}
   {visible.map((message,index)=>{const own=message.author_id===account?.id;const showDay=index===0||dayLabel(visible[index-1].created_at)!==dayLabel(message.created_at);const total=(message.votes||[]).reduce((sum,v)=>sum+v.count,0);return <div key={message.id}>
    {showDay&&<div className="chat-day"><span>{dayLabel(message.created_at)}</span></div>}
    <article className={`chat-message ${own?'is-own':''}`} tabIndex={-1} ref={node=>{if(node)nodes.current.set(message.id,node);else nodes.current.delete(message.id);}}>
     <div className="chat-avatar" aria-hidden="true">{message.author_name.split(' ').map(s=>s[0]).slice(0,2).join('')}</div>
     <div className="chat-bubble"><div className="chat-message-heading"><div><strong>{own?'You':message.author_name}</strong><span className={message.author_role==='admin'?'chat-admin-role':''}>{message.author_role.replace(' (test)','')}</span>{space==='intercollege'&&message.author_college_name&&<span className="chat-college-name">{message.author_college_name}</span>}</div><ChatMessageMenu message={message} own={own} canReply={canPost&&!pending} canReact={Boolean(communityCan(account,'react',space as CommunitySpace)&&!pending)} onReply={()=>{setReply(message);input.current?.focus();}} onDelete={()=>{setError('');setDeleteTarget(message);}} onReact={reaction=>{void react(message,reaction);}} onNotice={setNotice} onReport={account?.email_verified?()=>setReportId(message.id):undefined}/></div>
      {message.is_reply && (message.reply ? <button type="button" className="chat-quote" onClick={()=>{void jump(message.reply!.id);}} aria-label={`Go to original message from ${message.reply.author_name}`}><strong>{message.reply.author_name}</strong><span>{message.reply.body}</span></button>:<div className="chat-quote is-unavailable">Original message deleted or unavailable</div>)}
      <p className="chat-message-text">{message.body}</p>{Boolean(message.mentioned_colleges?.length)&&<div className="college-mention-tags">{message.mentioned_colleges!.map(id=><Link key={id} href={`/colleges/${encodeURIComponent(id)}`}>@{collegeDirectory.find(c=>c.id===id)?.name||id}</Link>)}</div>}
      {message.poll && <div className="chat-poll" role="group" aria-label={message.body}>{message.poll.options.map((option,i)=>{const selection=message.votes?.find(v=>v.option===i);const pct=total?Math.round((selection?.count||0)/total*100):0;return <button key={i} type="button" className={votePulse===`${message.id}:${i}`?'is-vote-popping':''} aria-pressed={Boolean(selection?.mine)} disabled={!communityCan(account,'vote',space as CommunitySpace)||pending} onClick={()=>{void vote(message,i);}}><span className="chat-poll-bar" style={{width:`${pct}%`}}/><span className="chat-poll-label">{selection?.mine&&<ChatIcon name="check"/>}{option}</span><small>{pct}%</small></button>;})}<span className="chat-poll-total">{total} {total===1?'vote':'votes'}{account?.email_verified?' · Tap an option to vote':''}</span></div>}
      {acceptedId===message.id&&<p className="chat-notice">? Helpful answer selected by the question author or admin</p>}{onChooseHelpful&&message.id!==topicRootId&&<button className="text-button" onClick={()=>onChooseHelpful(message.id)}>Mark as helpful answer</button>}<div className="chat-message-footer"><div className="chat-reaction-list">{(message.reactions||[]).filter(r=>r.count>0).map(reaction=><button key={reaction.reaction} type="button" className={`chat-reaction reaction-${reaction.reaction} ${reactionPulse?.id===message.id&&reactionPulse.reaction===reaction.reaction?'is-popping':''}`} aria-label={`${reaction.reaction}: ${reaction.count} reactions`} aria-pressed={reaction.mine} disabled={!communityCan(account,'vote',space as CommunitySpace)||pending} onClick={()=>{void react(message,reaction.reaction);}}><ChatIcon name={reaction.reaction}/><span className="chat-reaction-count" key={reaction.count}>{reaction.count}</span></button>)}</div><time dateTime={message.created_at} title={new Date(message.created_at).toLocaleString()}>{new Date(message.created_at).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}</time></div>
     </div>
    </article>
   </div>;})}
  </div>
  {unread&&<button type="button" className="chat-latest" onClick={()=>{pinned.current=true;feed.current?.scrollTo({top:feed.current.scrollHeight,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});setUnread(false);}}><ChatIcon name="arrow"/>Latest messages</button>}
  {error&&<p className="chat-error" role="alert">{error}<button type="button" onClick={()=>{void refresh();}}>Retry</button></p>}
  <p className={notice && !['Message sent.','Reaction updated.','Poll vote updated.'].includes(notice)?'chat-notice':'sr-only'} role="status">{notice}</p>
  {canPost ? <form className="chat-composer" onSubmit={event=>{event.preventDefault();void post(text);}}>
   {reply&&<div className="chat-reply-context"><ChatIcon name="reply"/><div><strong>Replying to {reply.author_id===account?.id?'yourself':reply.author_name}</strong><span>{reply.body}</span></div><button type="button" aria-label="Cancel reply" onClick={()=>{setReply(null);input.current?.focus();}}><ChatIcon name="close"/></button></div>}
   {!account?.test_mode&&<div className="college-mention-composer"><label>Notify a college <select value="" disabled={mentionedColleges.length>=3||pending} onChange={event=>{if(event.target.value)setMentionedColleges(old=>[...new Set([...old,event.target.value])]);}}><option value="">@ Choose a college</option>{collegeDirectory.filter(c=>!mentionedColleges.includes(c.id)).map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>{mentionedColleges.map(id=><button key={id} type="button" onClick={()=>setMentionedColleges(old=>old.filter(value=>value!==id))} aria-label={`Remove mention of ${collegeDirectory.find(c=>c.id===id)?.name||id}`}>@{collegeDirectory.find(c=>c.id===id)?.short||id} ?</button>)}<small>Up to 3 colleges ? verified members are notified ? one mention message per minute</small></div>}
   <div className="chat-compose-row"><div className="chat-compose-pill"><div className="chat-emoji-host" ref={emojiArea}><button type="button" className="chat-compose-action" aria-label="Add emoji" aria-expanded={emojiOpen} onClick={()=>setEmojiOpen(!emojiOpen)}><ChatIcon name="smile"/></button>{emojiOpen&&<div className="chat-emoji-picker" aria-label="Choose an emoji">{[['\u{1F49A}','green heart'],['\u{1F44D}','thumbs up'],['\u{1F60A}','smile'],['\u{1F389}','celebration']].map(([emoji,label])=><button key={label} type="button" aria-label={`Insert ${label}`} onClick={()=>{setText(old=>old+emoji);setEmojiOpen(false);input.current?.focus();}}>{emoji}</button>)}</div>}</div>
    <label className="sr-only" htmlFor="chat-message-input">Your message</label><textarea ref={input} id="chat-message-input" value={text} onChange={event=>setText(event.target.value)} rows={1} maxLength={2000} placeholder={reply?'Write your reply...':space==='intercollege'?'Connect across colleges...':'Message the community...'} required onKeyDown={event=>{if(event.key==='Enter'&&!event.shiftKey&&!event.nativeEvent.isComposing&&window.matchMedia('(pointer:fine)').matches){event.preventDefault();void post(text);}}}/>
    <button type="button" className="chat-compose-action" aria-label="Create a poll" title="Create poll" onClick={()=>{setError('');pollDialog.current?.showModal();}}><ChatIcon name="poll"/></button></div><button type="submit" className="chat-rocket" aria-label={pending?'Sending message':'Send message'} disabled={pending||!text.trim()} aria-busy={pending}><ChatIcon name="rocket"/></button></div>
  </form>:<div className="chat-signin">{!account?<><span>Browse freely. Sign in to join the conversation.</span><AuthTrigger className="outline">Sign in</AuthTrigger><Link href="/signup">Create account</Link></>:<span>This space is read-only for your account.</span>}</div>}
  {reportId&&<ContentReport kind="message" id={reportId} onClose={()=>setReportId(null)}/>}
  <dialog className="chat-dialog" ref={deleteDialog} onClose={()=>{setDeleteTarget(null);input.current?.focus();}} aria-labelledby="chat-delete-title"><div className="chat-dialog-heading"><h3 id="chat-delete-title">Delete your message?</h3><button type="button" className="popup-close" aria-label="Close delete confirmation" onClick={()=>deleteDialog.current?.close()}><ChatIcon name="close"/></button></div><p>This removes it from the conversation. Replies will show that the original is unavailable.</p><blockquote>{deleteTarget?.body}</blockquote>{error&&<p className="chat-error" role="alert">{error}</p>}<div className="chat-dialog-actions"><button className="outline" type="button" autoFocus onClick={()=>deleteDialog.current?.close()}>Keep message</button><button className="chat-delete-confirm" type="button" disabled={pending} onClick={()=>{void remove();}}>{pending?'Deleting...':'Delete message'}</button></div></dialog>
  <dialog className="chat-dialog" ref={pollDialog} aria-labelledby="chat-poll-title"><form onSubmit={async event=>{event.preventDefault();const form=event.currentTarget;const data=new FormData(form);const options=[1,2,3,4].map(i=>String(data.get(`option${i}`)||'').trim()).filter(Boolean);if(await post(String(data.get('question')||''),options)){form.reset();pollDialog.current?.close();}}}><div className="chat-dialog-heading"><h3 id="chat-poll-title">Ask the community</h3><button type="button" className="chat-compose-action" aria-label="Close poll" onClick={()=>pollDialog.current?.close()}><ChatIcon name="close"/></button></div><p>Create a poll with two to four choices. Each person gets one vote and can change it.</p><label>Your question<input name="question" required maxLength={240} placeholder="What would you like to know?"/></label>{[1,2,3,4].map(i=><label key={i}>Option {i}{i>2?' (optional)':''}<input name={`option${i}`} required={i<3} maxLength={80}/></label>)}{error&&<p className="chat-error" role="alert">{error}</p>}<button className="button" disabled={pending}>{pending?'Posting...':'Create poll'}</button></form></dialog>
 </div>;
}
