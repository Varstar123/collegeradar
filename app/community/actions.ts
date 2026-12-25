'use server';
import colleges from '@/lib/colleges.json';
import {readLocalAdminState,mutateLocalAdminState} from '@/lib/local-admin-store';
import {readDatabaseMessages} from '@/lib/community-message-reader';
import { authClient, getAccount } from '@/lib/auth/server';
import {accountQuery} from '@/lib/neon/database';
import { testAccount,localTestingAllowed } from '@/lib/auth/testing';
import { communityCan, communityPermissions, type CommunitySpace } from '@/lib/community-permissions';
import { reactionTypes, type ChatMessage, type ReactionType } from '@/lib/chat';
import type { CommunityActivity } from '@/lib/community-activity';
import {canReadCommunityEvent} from '@/lib/community-event-access';
const validSpace=(space:string)=>['global','intercollege','events'].includes(space);
const uuid=(id:string)=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
const fields='id,author_id,author_name,author_role,author_college_name,body,created_at,space,reply_to,is_reply,poll,mentioned_colleges,topic_id,thread_root_id,reply:community_messages!community_messages_reply_to_fkey(id,author_name,body)';
export async function readCommunityActivity(): Promise<CommunityActivity> {
 const account = await getAccount();
 if (!account) return { accountId: null, latest: {} };
 const module = account.role === 'admin' ? 'admin' : account.college_id && ['student', 'faculty'].includes(account.role) ? 'college' : 'normal';
 const spaces = (['global', 'intercollege', 'events', 'suggestions'] as const).filter(space => communityCan(account,'read',space));
 if (account.test_mode) {
  const latest: CommunityActivity['latest'] = {};
  for (const message of await testMessages()) {
   const space = message.space as CommunitySpace;
   if (space!=='events' && message.author_id !== account.id && spaces.includes(space) && (!latest[space] || Date.parse(message.created_at) > Date.parse(latest[space]!))) latest[space] = message.created_at;
  }
  for(const event of (await readLocalAdminState()).events){if(event.author_id!==account.id&&canReadCommunityEvent(account,event)&&(!latest.events||event.created_at>latest.events))latest.events=event.created_at;}
  return { accountId: account.id, latest };
 }
 const client = await authClient();
 if (!client) return { accountId: account.id, latest: {}, error: 'Community updates are unavailable.' };
 const results = await Promise.all(spaces.map(async space => {
  if(space==='events'){
   try{const {rows}=await accountQuery('SELECT max(created_at) AS newest FROM public.community_events WHERE author_id<>$1',[account.id],account.id);return {space,timestamp:rows[0]?.newest as string|undefined,error:null};}
   catch{return {space,timestamp:undefined,error:true};}
  }
  const table = space === 'suggestions' ? 'community_suggestions' : 'community_messages';
  let query = client.from(table).select('created_at').neq('author_id', account.id);
  if (space !== 'suggestions') query = query.eq('space', space);
  const { data, error } = await query.order('created_at', { ascending: false }).limit(1);
  return { space, timestamp: data?.[0]?.created_at as string | undefined, error };
 }));
 if (results.some(result => result.error)) return { accountId: account.id, latest: {}, error: 'Community updates could not be checked.' };
 return { accountId: account.id, latest: Object.fromEntries(results.filter(result => result.timestamp).map(result => [result.space, result.timestamp])) };
}
export async function readMessages(space:string,topicId?:string):Promise<{messages:ChatMessage[];error?:string}>{
 if(!validSpace(space))return {messages:[],error:'Choose a community space.'};
 const viewer=await getAccount();if(!communityCan(viewer,'read',space as CommunitySpace))return {messages:[],error:'This conversation is restricted.'};
 if(topicId&&(!uuid(topicId)||space!=='global'))return {messages:[],error:'Question unavailable.'};
 if(viewer?.test_mode||(!viewer&&await localTestingAllowed())){
  const state=await readLocalAdminState();if(topicId&&!state.topics.some(row=>row.id===topicId&&!state.removed_messages.includes(row.root_id)))return {messages:[],error:'Question unavailable.'};
  const messages=(await testMessages()).filter(m=>m.space===space&&(!topicId||m.topic_id===topicId));
  return {messages:messages.map(m=>({...m,reply:m.reply_to?messages.find(original=>original.id===m.reply_to)||null:null}))};
 }
 if(topicId){const {rows}=await accountQuery('SELECT public.community_can_read_topic($1) AS allowed',[topicId],viewer?.id??null);if(!rows[0].allowed)return {messages:[],error:'Question unavailable.'};}
 const client=await authClient();if(!client)return {messages:[],error:'Community messaging is being set up. You can continue exploring.'};
 return readDatabaseMessages(client,space,topicId);
}
export async function findChatMessage(id:string,space:string):Promise<{message?:ChatMessage;error?:string}>{
 if(!uuid(id)||!validSpace(space))return {error:'Message unavailable.'};
 if(!communityCan(await getAccount(),'read',space as CommunitySpace))return {error:'Message unavailable.'};
 if(await testAccount()){const result=await readMessages(space);return {message:result.messages.find(m=>m.id===id),error:result.error};}
 const client=await authClient();if(!client)return {error:'Message unavailable.'};
 const {data,error}=await client.from('community_messages').select(fields).eq('space',space).eq('id',id).maybeSingle();
 return {message:data as unknown as ChatMessage||undefined,error:error?'Message unavailable.':undefined};
}
export async function sendMessage(space:string,body:string,replyTo:string|null=null,pollOptions:string[]|null=null,mentionedColleges:string[]=[]){
 const account=await getAccount();if(!account?.email_verified)return {error:'Sign in to send messages.'};
 if(!communityCan(account,'post',space as CommunitySpace))return {error:'Your account cannot post in this space right now.'};
 if(!validSpace(space)||typeof body!=='string'||!body.trim()||body.trim().length>2000)return {error:'Enter a message of up to 2,000 characters.'};
 if(replyTo!==null&&(typeof replyTo!=='string'||!uuid(replyTo)))return {error:'Choose a valid message to reply to.'};
 if(pollOptions!==null&&(!Array.isArray(pollOptions)||pollOptions.length<2||pollOptions.length>4||pollOptions.some(o=>typeof o!=='string'||!o.trim()||o.trim().length>80)||new Set(pollOptions.map(o=>o.trim().toLowerCase())).size!==pollOptions.length))return {error:'Use two to four different poll options, each up to 80 characters.'};
 if(!Array.isArray(mentionedColleges)||mentionedColleges.length>3||mentionedColleges.some(id=>typeof id!=='string'||id.length>100))return {error:'Choose up to three colleges.'};
 if(account.test_mode&&mentionedColleges.length)return {error:'College mentions require a real verified account.'};
 const poll=pollOptions?{options:pollOptions.map(o=>o.trim())}:null;
 if(account.test_mode){
  const policy=communityPermissions(account.role==='admin'?'admin':account.role==='student'||account.role==='faculty'?'college':'normal',space as CommunitySpace);if(!policy.canPost)return {error:'This test role cannot post in this space.'};
  if(body.length>500)return {error:'Use up to 500 characters per test message.'};
  const messages=await testMessages();
  if(replyTo&&!messages.some(m=>m.id===replyTo&&m.space===space))return {error:'The original message is no longer available.'};
  const parent=replyTo?messages.find(row=>row.id===replyTo):null;
  const message:ChatMessage={id:crypto.randomUUID(),author_id:account.id,author_name:account.display_name,author_role:`${account.account_kind} (test)`,author_college_name:space==='intercollege'?(colleges.find(c=>c.id===account.college_id)?.name||null):null,body:body.trim(),created_at:new Date().toISOString(),space,reply_to:replyTo,is_reply:Boolean(replyTo),poll,topic_id:parent?.topic_id??null,thread_root_id:parent?(parent.thread_root_id??parent.id):null};
  await mutateLocalAdminState(state=>{state.messages.push(message);});return {};
 }
 const client=await authClient();const {error}=await client!.from('community_messages').insert({space,body:body.trim(),college_id:null,reply_to:replyTo,poll,...(mentionedColleges.length?{mentioned_colleges:[...new Set(mentionedColleges)]}:{})});
 return {error:error?'Message could not be sent. Check your access and retry. College mentions have a one-minute cooldown.':undefined};
}
export async function deleteCommunityMessage(id:string){
 const account=await getAccount();if(!account)return {error:'Sign in to delete your message.'};
 if(!uuid(id))return {error:'Choose a valid message.'};
 if(account.test_mode){await mutateLocalAdminState(state=>{state.messages=state.messages.filter(message=>message.id!==id||message.author_id!==account.id);});return {};}
 const client=await authClient();const {error}=await client!.from('community_messages').delete().eq('id',id).eq('author_id',account.id);
 return {error:error?'Could not delete this message. Please try again.':undefined};
}
export async function reactToMessage(id:string,reaction:ReactionType,enabled:boolean){
 const account=await getAccount();if(!account?.email_verified)return {error:'Sign in to react.'};
 if(!communityCan(account,'react','global'))return {error:'Community interactions are currently restricted.'};
 if(!uuid(id)||!reactionTypes.includes(reaction)||typeof enabled!=='boolean')return {error:'Choose a valid reaction.'};
 if(account.test_mode){
  const messages=await testMessages();const message=messages.find(m=>m.id===id);if(!message)return {error:'Message unavailable.'};
  if(!communityCan(account,'read',message.space as CommunitySpace))return {error:'This test role cannot access this conversation.'};
  await mutateLocalAdminState(state=>{const users=state.reactions[id]||{};const values=(users[account.id]||[]).filter(value=>value!==reaction);if(enabled)values.push(reaction);users[account.id]=values;state.reactions[id]=users;});return {};

 }
 const client=await authClient();const {error}=await client!.rpc('set_message_reaction',{target:id,kind:reaction,enabled});return {error:error?'Reaction could not be saved. Please try again.':undefined};
}
export async function voteInPoll(id:string,option:number){
 const account=await getAccount();if(!account?.email_verified)return {error:'Sign in to vote.'};
 if(!communityCan(account,'vote','global'))return {error:'Community interactions are currently restricted.'};
 if(!uuid(id)||!Number.isInteger(option)||option< -1||option>3)return {error:'Choose a valid poll option.'};
 if(account.test_mode){
  const messages=await testMessages();const message=messages.find(m=>m.id===id);if(!message?.poll||option>=message.poll.options.length)return {error:'Poll unavailable.'};
  if(!communityCan(account,'read',message.space as CommunitySpace))return {error:'This test role cannot access this conversation.'};
  await mutateLocalAdminState(state=>{const users=state.votes[id]||{};if(option===-1)delete users[account.id];else users[account.id]=option;state.votes[id]=users;});return {};

 }
 const client=await authClient();const {error}=await client!.rpc('set_poll_vote',{target:id,choice:option});return {error:error?'Vote could not be saved. Please try again.':undefined};
}
async function testMessages():Promise<ChatMessage[]>{
 const account=await testAccount();
 const state=await readLocalAdminState();
 return state.messages.filter(message=>!state.removed_messages.includes(message.id)).map(message=>{
  const reactions=state.reactions[message.id]||{};const votes=state.votes[message.id]||{};
  return {...message,reactions:reactionTypes.map(reaction=>({reaction,count:Object.values(reactions).filter(values=>values.includes(reaction)).length,mine:(reactions[account?.id??'']||[]).includes(reaction)})).filter(item=>item.count>0),votes:[0,1,2,3].map(option=>({option,count:Object.values(votes).filter(value=>value===option).length,mine:votes[account?.id??'']===option})).filter(item=>item.count>0)};
 });
}
