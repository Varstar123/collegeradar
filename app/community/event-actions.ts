'use server';
import {getAccount} from '@/lib/auth/server';
import {readCurrentEventState} from '@/lib/local-event-cleanup';
import {localTestingAllowed} from '@/lib/auth/testing';
import {communityCan,communityRestricted} from '@/lib/community-permissions';
import {accountQuery} from '@/lib/neon/database';
import {mutateLocalAdminState,readLocalAdminState} from '@/lib/local-admin-store';
import type {CommunityEvent,EventInput} from '@/lib/community-events';
import {canReadCommunityEvent} from '@/lib/community-event-access';
import {reactionTypes,type ReactionType} from '@/lib/chat';
import colleges from '@/lib/colleges.json';
const uuid=(id:string)=>/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id);
type Result={id?:string;error?:string};
export async function deleteEvent(id:string):Promise<Result>{
 const account=await getAccount();
 if(!account?.email_verified||communityRestricted(account,'suspend')||!uuid(id))return {error:'Sign in with an active account to delete your event.'};
 if(account.test_mode)return mutateLocalAdminState(state=>{
  const event=state.events.find(row=>row.id===id);
  if(!event||event.author_id!==account.id)return {error:'Only the creator can delete this event.'};
  event.deleted_at??=new Date().toISOString();delete state.event_saves[id];return {};
 });
 try{await accountQuery('SELECT public.community_delete_event($1)',[id],account.id);return {};}catch{return {error:'Only the creator can delete this event. Please retry if the event is yours.'};}
}
export async function setEventSaved(id:string,saved:boolean):Promise<Result>{
 const account=await getAccount();
 if(!account?.email_verified||communityRestricted(account,'suspend')||!uuid(id)||typeof saved!=='boolean')return {error:'Sign in with an active account to save events.'};
 if(account.test_mode)return mutateLocalAdminState(state=>{
  const event=state.events.find(row=>row.id===id);
  if(!event||!canReadCommunityEvent(account,event))return {error:'Event unavailable.'};
  const people=(state.event_saves[id]??[]).filter(person=>person!==account.id);
  if(saved)people.push(account.id);state.event_saves[id]=people;return {};
 });
 try{await accountQuery('SELECT public.community_save_event_preference($1,$2)',[id,saved],account.id);return {};}catch{return {error:'This event could not be saved. Check your access and retry.'};}
}
export async function reactToEvent(id:string,reaction:ReactionType,enabled:boolean):Promise<Result>{
 const account=await getAccount();
 if(!account||!communityCan(account,'react','events')||!uuid(id)||!reactionTypes.includes(reaction)||typeof enabled!=='boolean')return {error:'Sign in with an active account to react.'};
 if(account.test_mode)return mutateLocalAdminState(state=>{
  const event=state.events.find(row=>row.id===id);
  if(!event||!canReadCommunityEvent(account,event))return {error:'Event unavailable.'};
  const users=state.reactions[`event:${id}`]??{};
  const values=(users[account.id]??[]).filter(value=>value!==reaction);if(enabled)values.push(reaction);
  users[account.id]=values;state.reactions[`event:${id}`]=users;return {};
 });
 try{await accountQuery('SELECT public.community_react_event($1,$2,$3)',[id,reaction,enabled],account.id);return {};}catch{return {error:'The reaction could not be saved.'};}
}
export async function eventFeed():Promise<{events:CommunityEvent[];error?:string}>{
 const account=await getAccount();
 if(await localTestingAllowed()){
  const state=await readCurrentEventState();
  return {events:state.events.filter(row=>canReadCommunityEvent(account,row)).map(row=>{
   const imageIds=row.images?.map(image=>image.id)??(row.poster_id?[row.poster_id]:[]);
   const reactions=state.reactions[`event:${row.id}`]??{};
   return {...row,saved:(state.event_saves[row.id]??[]).includes(account?.id??''),college_name:colleges.find(college=>college.id===row.college_id)?.name??'',images:imageIds.map(id=>({id,alt:state.poster_assets.find(asset=>asset.id===id)?.alt??row.title})),reactions:reactionTypes.map(reaction=>({reaction,count:Object.values(reactions).filter(values=>values.includes(reaction)).length,mine:(reactions[account?.id??'']??[]).includes(reaction)}))};
  }).sort((a,b)=>b.created_at.localeCompare(a.created_at)).slice(0,100)};
 }
 if(!process.env.DATABASE_URL)return {events:[],error:'Events are unavailable right now.'};
 try{const {rows}=await accountQuery('SELECT feed.*,event.show_time,EXISTS(SELECT 1 FROM public.community_event_saves saved WHERE saved.event_id=feed.id AND saved.author_id=$1) AS saved FROM public.community_event_feed() feed JOIN public.community_events event ON event.id=feed.id WHERE event.deleted_at IS NULL',[account?.id??null],account?.id??null);return {events:rows};}catch{return {events:[],error:'Events could not load. Please retry.'};}
}
export async function saveEvent(input:EventInput):Promise<Result>{
 const account=await getAccount();if(!account||!communityCan(account,'submit-event','events'))return {error:'Only an active, verified college student can create events.'};
 if(!input||typeof input!=='object')return {error:'Enter the event details.'};
 if(typeof input.title!=='string'||input.title.trim().length<5||input.title.length>500)return {error:'Use 5 to 500 characters for the event title.'};
 if(typeof input.description!=='string'||input.description.trim().length<20||input.description.length>2000)return {error:'Use 20 to 2,000 characters for the event description.'};
 if(typeof input.organizer!=='string'||input.organizer.trim().length<3||input.organizer.length>120)return {error:'Use 3 to 120 characters for the organizer.'};
 if(typeof input.venue!=='string'||input.venue.trim().length<3||input.venue.length>200)return {error:'Use 3 to 200 characters for the venue.'};
 if(typeof input.price!=='string'||input.price.length>100)return {error:'Keep the entry fee text within 100 characters.'};
 if((input.id&&!uuid(input.id))||!['public','students','college'].includes(input.audience)||(input.poster_id&&!uuid(input.poster_id)))return {error:'Choose a valid event, image and audience.'};
 if(typeof input.starts_at!=='string'||typeof input.ends_at!=='string'||(input.registration_deadline!==null&&typeof input.registration_deadline!=='string'))return {error:'Choose valid event dates.'};
 if(input.show_time!==undefined&&typeof input.show_time!=='boolean')return {error:'Choose whether to include the event time.'};
 const imageIds=input.image_ids??(input.poster_id?[input.poster_id]:[]);
 if(!Array.isArray(imageIds)||imageIds.length>3||new Set(imageIds).size!==imageIds.length||imageIds.some(id=>typeof id!=='string'||!uuid(id)))return {error:'Choose up to three different images.'};
 input={...input,organizer:input.organizer.trim(),venue:input.venue.trim(),price:input.price.trim(),show_time:input.show_time??false,image_ids:imageIds,poster_id:imageIds[0]??null};
 const starts=Date.parse(input.starts_at),ends=Date.parse(input.ends_at),deadline=input.registration_deadline?Date.parse(input.registration_deadline):null;
 if(!Number.isFinite(starts)||!Number.isFinite(ends)||ends<=starts||(deadline!==null&&(!Number.isFinite(deadline)||deadline>starts)))return {error:'The end must follow the start, and registration must close by the start.'};
 if(typeof input.registration_url!=='string'||input.registration_url.length>1000)return {error:'Use a valid HTTPS registration URL.'};
 input.registration_url=input.registration_url.trim();
 if(input.registration_url){try{const url=new URL(input.registration_url);if(url.protocol!=='https:'||url.username||url.password)throw Error();}catch{return {error:'Use a valid HTTPS registration URL.'};}}
 if(account.test_mode)return mutateLocalAdminState(state=>{
  const old=state.events.find(row=>row.id===input.id);if(old?.deleted_at)return {error:'Event unavailable.'};if(old&&old.author_id!==account.id&&account.role!=='admin')return {error:'Only the organizer can edit this event.'};
  if(!old&&state.events.filter(row=>row.author_id===account.id&&Date.parse(row.created_at)>Date.now()-86400000).length>=10)return {error:'Please wait before creating more events.'};
  if(imageIds.some(id=>!state.poster_assets.some(row=>row.id===id&&row.author_id===account.id&&row.ready)||state.events.some(row=>row.id!==old?.id&&(row.images?.some(image=>image.id===id)||row.poster_id===id))))return {error:'Choose your own uploaded images. An image can belong to only one event.'};
  const now=new Date().toISOString(),status=old?.status==='cancelled'?'cancelled':'published';
  const next:CommunityEvent={...input,images:imageIds.map(id=>({id,alt:state.poster_assets.find(asset=>asset.id===id)!.alt})),id:old?.id??input.id??crypto.randomUUID(),author_id:old?.author_id??account.id,author_name:old?.author_name??account.display_name,college_id:account.role==='admin'?(input.college_id??old?.college_id??null):account.college_id,title:input.title.trim(),description:input.description.trim(),status,review_note:'',created_at:old?.created_at??now,updated_at:now,published_at:old?.published_at??now,moderation_hidden:old?.moderation_hidden??false};
  if(next.audience==='college'&&!next.college_id)return {error:'A college is required for a college-only event.'};
  if(old)Object.assign(old,next);else state.events.push(next);return {id:next.id};
 });
 try{const {rows}=await accountQuery('SELECT public.community_save_event_card($1) AS id',[JSON.stringify(input)],account.id);return {id:rows[0].id};}catch(error){return {error:(error as {code?:string}).code==='P0001'?(error as Error).message:'The event could not be saved. Check the fields and retry.'};}
}
export async function eventAction(id:string,action:string,note=''):Promise<Result>{
 const account=await getAccount();if(!account||(!communityCan(account,'submit-event','events')&&!communityCan(account,'moderate','events'))||!uuid(id)||!['submit','approve','publish','changes','cancel'].includes(action)||typeof note!=='string'||note.length>1000)return {error:'An active event contributor and a valid action are required.'};
 if(account.test_mode)return mutateLocalAdminState(state=>{
  const event=state.events.find(row=>row.id===id);if(!event)return {error:'Event unavailable.'};const own=event.author_id===account.id,publisher=account.role==='admin';let next:CommunityEvent['status'];
  if(action==='submit'&&own&&['draft','changes-requested'].includes(event.status))next='submitted';
  else if(action==='approve'&&publisher&&event.status==='submitted')next='approved';
  else if(action==='publish'&&publisher&&event.status==='approved'&&Date.parse(event.ends_at)>Date.now()&&!event.moderation_hidden)next='published';
  else if(action==='changes'&&publisher&&['submitted','approved'].includes(event.status)&&note.trim().length>=5)next='changes-requested';
  else if(action==='cancel'&&(own||publisher)&&event.status!=='cancelled'&&note.trim().length>=5)next='cancelled';
  else if((action==='submit'&&own&&event.status==='submitted')||(action==='approve'&&publisher&&event.status==='approved')||(action==='publish'&&publisher&&event.status==='published')||(action==='cancel'&&(own||publisher)&&event.status==='cancelled'))return {};
  else return {error:'This action is not allowed in the event’s current state.'};
  event.status=next;event.review_note=note;event.updated_at=new Date().toISOString();if(next==='published')event.published_at??=event.updated_at;return {};
 });
 try{await accountQuery('SELECT public.community_event_action($1,$2,$3)',[id,action,note],account.id);return {};}catch(error){return {error:(error as {code?:string}).code==='P0001'?(error as Error).message:'The event action could not be saved.'};}
}
