'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import ChatIcon from './chat-icon';
import { reactionTypes, type ChatMessage, type ReactionType } from '@/lib/chat';
export default function ChatMessageMenu({message,own,canReply,canReact,onReply,onDelete,onReact,onNotice,onReport}:{message:ChatMessage;own:boolean;canReply:boolean;canReact:boolean;onReply:()=>void;onDelete:()=>void;onReact:(reaction:ReactionType)=>void;onNotice:(notice:string)=>void;onReport?:()=>void}){
 const [position,setPosition]=useState<{top:number;left:number}|null>(null);
 const trigger=useRef<HTMLButtonElement>(null);const menu=useRef<HTMLDivElement>(null);const id=useId();
 function close(restore=false){setPosition(null);if(restore)trigger.current?.focus();}
 function open(){if(position){close(true);return;}const bounds=trigger.current!.getBoundingClientRect();const height=(canReact?48:0)+(canReply?44:0)+44+(own?44:0)+(onReport?44:0)+16;setPosition({left:Math.min(Math.max(8,bounds.right-192),window.innerWidth-200),top:Math.max(8,bounds.bottom+height>window.innerHeight-8?bounds.top-height:bounds.bottom+5)});}
 useEffect(()=>{
  if(!position)return;
  menu.current?.querySelector<HTMLButtonElement>('[role=menuitem]')?.focus();
  const outside=(event:PointerEvent)=>{if(!menu.current?.contains(event.target as Node)&&!trigger.current?.contains(event.target as Node))close();};
  const moved=(event:Event)=>{if(!menu.current?.contains(event.target as Node))close();};
  document.addEventListener('pointerdown',outside);window.addEventListener('resize',moved);window.addEventListener('scroll',moved,true);
  return()=>{document.removeEventListener('pointerdown',outside);window.removeEventListener('resize',moved);window.removeEventListener('scroll',moved,true);};
 },[position]);
 return <><button ref={trigger} type="button" className="chat-message-more" aria-label={`Message options for ${message.author_name}`} aria-haspopup="menu" aria-expanded={Boolean(position)} aria-controls={position?id:undefined} onClick={open} onKeyDown={event=>{if(event.key==='ArrowDown'){event.preventDefault();open();}}}><ChatIcon name="dots"/></button>
 {position && createPortal(<div className="chat-action-menu" id={id} ref={menu} role="menu" aria-label="Message actions" style={position} onKeyDown={event=>{
  const buttons=Array.from(menu.current?.querySelectorAll<HTMLButtonElement>('[role=menuitem]')||[]);const index=buttons.indexOf(document.activeElement as HTMLButtonElement);
  if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close(true);}
  else if(event.key==='Tab'){close(true);}
  else if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)){event.preventDefault();buttons[event.key==='Home'?0:event.key==='End'?buttons.length-1:event.key==='ArrowDown'?(index+1)%buttons.length:(index-1+buttons.length)%buttons.length]?.focus();}
  else if(event.key.length===1){buttons.find(button=>button.textContent?.trim().toLowerCase().startsWith(event.key.toLowerCase()))?.focus();}
 }}>
 {canReact && <div className="chat-menu-reactions" role="none">{reactionTypes.map(reaction=><button type="button" role="menuitem" key={reaction} aria-label={`React with ${reaction==='thumbsup'?'thumbs up':reaction==='heart'?'love':'laughter'}`} onClick={()=>{close(true);onReact(reaction);}}><ChatIcon name={reaction}/></button>)}</div>}
 {canReply && <button type="button" role="menuitem" onClick={()=>{close();onReply();}}><ChatIcon name="reply"/>Reply</button>}
 <button type="button" role="menuitem" onClick={async()=>{close(true);try{await navigator.clipboard.writeText(message.body);onNotice('Message copied.');}catch{onNotice('Could not copy. Select the message text to copy it.');}}}><ChatIcon name="copy"/>Copy text</button>
 {onReport&&<button type="button" role="menuitem" onClick={()=>{close();onReport();}}>? Report content</button>}
 {own && <button type="button" className="chat-menu-delete" role="menuitem" onClick={()=>{close();onDelete();}}><ChatIcon name="trash"/>Delete message</button>}
 </div>,document.body)}</>;
}
