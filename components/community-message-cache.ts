'use client';
import {readMessages} from '@/app/community/actions';
import type {ChatMessage} from '@/lib/chat';
type Result={messages:ChatMessage[];error?:string};
type Entry={result:Result;updated:number};
const cache=new Map<string,Entry>();
const pending=new Map<string,Promise<Result>>();
const ttl=30000;
let generation=0;
export function clearMessageCache(){generation++;cache.clear();pending.clear();preloadedAt=0;}
let preload:Promise<void>|null=null;let preloadedAt=0;
const id=(key:string,space:string)=>`${key}:${space}`;
function remember(key:string,space:string,result:Result,started:number){
 const name=id(key,space);if((cache.get(name)?.updated||0)>started)return;
 if(result.error){cache.delete(name);return;}
 cache.set(name,{result:{messages:[...result.messages]},updated:started});
 if(cache.size>12)cache.delete(cache.keys().next().value!);
}
export function cachedMessages(key:string,space:string):Result|undefined{
 const entry=cache.get(id(key,space));
 return entry&&Date.now()-entry.updated<ttl?{messages:[...entry.result.messages]}:undefined;
}
export function preloadMessages():Promise<void>{
 if(preload)return preload;
 if(Date.now()-preloadedAt<ttl)return Promise.resolve();
 const started=Date.now(),version=generation;
 preload=fetch('/api/community/preload',{cache:'no-store'}).then(async response=>{
  if(!response.ok)throw Error('Preload unavailable');
  const data: {key:string;rooms:Record<string,Result>}=await response.json();
  if(version!==generation)return;
  for(const [space,result]of Object.entries(data.rooms))remember(data.key,space,result,started);
  preloadedAt=started;
 }).catch(()=>{/* Opening a chat retries through its normal read action. */}).finally(()=>{preload=null;});
 return preload;
}
export async function loadMessages(key:string,space:string,force=false,topicId?:string):Promise<Result>{
 if(!force){const cached=cachedMessages(key,space);if(cached)return cached;await preloadMessages();const warmed=cachedMessages(key,space);if(warmed)return warmed;}
 const name=id(key,space);const existing=pending.get(name);if(existing)return existing;
 const started=Date.now(),version=generation;const request=readMessages(space,topicId).then(result=>{if(version!==generation)return {messages:[],error:'Access changed. Reload this conversation.'};remember(key,space,result,started);return {...result,messages:[...result.messages]};}).finally(()=>pending.delete(name));
 pending.set(name,request);return request;
}
