'use server';
import colleges from '@/lib/colleges.json';
import { cookies } from 'next/headers';
import { authClient, getAccount } from '@/lib/auth/server';
import { testAccount } from '@/lib/auth/testing';
import { communityPermissions, type CommunitySpace } from '@/lib/community-permissions';
import { reactionTypes, type ChatMessage, type ReactionType } from '@/lib/chat';
import type { CommunityActivity } from '@/lib/community-activity';
const validSpace=(space:string)=>['global','intercollege','events'].includes(space);
const uuid=(id:string)=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
const fields='id,author_id,author_name,author_role,author_college_name,body,created_at,space,reply_to,is_reply,poll,reply:community_messages!community_messages_reply_to_fkey(id,author_name,body)';
export async function readCommunityActivity(): Promise<CommunityActivity> {
 const account = await getAccount();
 if (!account) return { accountId: null, latest: {} };
 const module = account.role === 'admin' ? 'admin' : account.college_id && ['student', 'faculty'].includes(account.role) ? 'college' : 'normal';
 const spaces = (['global', 'intercollege', 'events', 'suggestions'] as const).filter(space => communityPermissions(module, space).canRead);
 if (account.test_mode) {
  const latest: CommunityActivity['latest'] = {};
  for (const message of await testMessages()) {
   const space = message.space as CommunitySpace;
   if (message.author_id !== account.id && spaces.includes(space) && (!latest[space] || Date.parse(message.created_at) > Date.parse(latest[space]!))) latest[space] = message.created_at;
  }
  return { accountId: account.id, latest };
 }
 const client = await authClient();
 if (!client) return { accountId: account.id, latest: {}, error: 'Community updates are unavailable.' };
 const results = await Promise.all(spaces.map(async space => {
  const table = space === 'suggestions' ? 'community_suggestions' : 'community_messages';
  let query = client.from(table).select('created_at').neq('author_id', account.id);
  if (space !== 'suggestions') query = query.eq('space', space);
  const { data, error } = await query.order('created_at', { ascending: false }).limit(1);
  return { space, timestamp: data?.[0]?.created_at as string | undefined, error };
 }));
 if (results.some(result => result.error)) return { accountId: account.id, latest: {}, error: 'Community updates could not be checked.' };
 return { accountId: account.id, latest: Object.fromEntries(results.filter(result => result.timestamp).map(result => [result.space, result.timestamp])) };
}
export async function readMessages(space:string):Promise<{messages:ChatMessage[];error?:string}>{
 if(!validSpace(space))return {messages:[],error:'Choose a community space.'};
 const test=await testAccount();
 if(test){
  const policy=communityPermissions(test.role==='student'||test.role==='faculty'?'college':'normal',space as CommunitySpace);
  if(!policy.canRead)return {messages:[],error:'Intercollege is for student and faculty accounts.'};
  const messages=(await testMessages()).filter(m=>m.space===space);
  return {messages:messages.map(m=>({...m,reply:m.reply_to?messages.find(original=>original.id===m.reply_to)||null:null}))};
 }
 const client=await authClient();if(!client)return {messages:[],error:'Community messaging is being set up. You can continue exploring.'};
 const {data,error}=await client.from('community_messages').select(fields).eq('space',space).order('created_at',{ascending:false}).limit(100);
 if(error)return {messages:[],error:'Conversations could not be loaded. Please try again.'};
 const messages=((data||[]) as unknown as ChatMessage[]).reverse();
 if(!messages.length)return {messages};
 const targets=messages.map(m=>m.id);
 const [reactions,votes]=await Promise.all([client.rpc('message_reaction_summary',{targets}),client.rpc('message_poll_summary',{targets})]);
 if(reactions.error||votes.error)return {messages,error:'Messages loaded, but reactions and poll results are unavailable. Please try again.'};
 return {messages:messages.map(m=>({...m,reactions:(reactions.data||[]).filter((r:{message_id:string})=>r.message_id===m.id).map((r:{reaction:ReactionType;count:number;mine:boolean})=>({reaction:r.reaction,count:Number(r.count),mine:Boolean(r.mine)})),votes:(votes.data||[]).filter((v:{message_id:string})=>v.message_id===m.id).map((v:{option:number;count:number;mine:boolean})=>({option:v.option,count:Number(v.count),mine:Boolean(v.mine)}))}))};
}
export async function findChatMessage(id:string,space:string):Promise<{message?:ChatMessage;error?:string}>{
 if(!uuid(id)||!validSpace(space))return {error:'Message unavailable.'};
 if(await testAccount()){const result=await readMessages(space);return {message:result.messages.find(m=>m.id===id),error:result.error};}
 const client=await authClient();if(!client)return {error:'Message unavailable.'};
 const {data,error}=await client.from('community_messages').select(fields).eq('space',space).eq('id',id).maybeSingle();
 return {message:data as unknown as ChatMessage||undefined,error:error?'Message unavailable.':undefined};
}
export async function sendMessage(space:string,body:string,replyTo:string|null=null,pollOptions:string[]|null=null){
 const account=await getAccount();if(!account?.email_verified)return {error:'Sign in to send messages.'};
 if(!validSpace(space)||typeof body!=='string'||!body.trim()||body.trim().length>2000)return {error:'Enter a message of up to 2,000 characters.'};
 if(replyTo!==null&&(typeof replyTo!=='string'||!uuid(replyTo)))return {error:'Choose a valid message to reply to.'};
 if(pollOptions!==null&&(!Array.isArray(pollOptions)||pollOptions.length<2||pollOptions.length>4||pollOptions.some(o=>typeof o!=='string'||!o.trim()||o.trim().length>80)||new Set(pollOptions.map(o=>o.trim().toLowerCase())).size!==pollOptions.length))return {error:'Use two to four different poll options, each up to 80 characters.'};
 const poll=pollOptions?{options:pollOptions.map(o=>o.trim())}:null;
 if(account.test_mode){
  const policy=communityPermissions(account.role==='student'||account.role==='faculty'?'college':'normal',space as CommunitySpace);if(!policy.canPost)return {error:'This test role cannot post in this space.'};
  if(body.length>500)return {error:'Use up to 500 characters per test message.'};
  const messages=await testMessages();
  if(replyTo&&!messages.some(m=>m.id===replyTo&&m.space===space))return {error:'The original message is no longer available.'};
  messages.push({id:crypto.randomUUID(),author_id:account.id,author_name:account.display_name,author_role:`${account.account_kind} (test)`,author_college_name:space==='intercollege'?(colleges.find(c=>c.id===account.college_id)?.name||null):null,body:body.trim(),created_at:new Date().toISOString(),space,reply_to:replyTo,is_reply:Boolean(replyTo),poll});
  await storeTestMessages(messages);return {};
 }
 const client=await authClient();const {error}=await client!.from('community_messages').insert({space,body:body.trim(),college_id:null,reply_to:replyTo,poll});
 return {error:error?'Message could not be sent. Check your access or wait a few seconds and try again.':undefined};
}
export async function deleteCommunityMessage(id:string){
 const account=await getAccount();if(!account)return {error:'Sign in to delete your message.'};
 if(!uuid(id))return {error:'Choose a valid message.'};
 if(account.test_mode){await storeTestMessages((await testMessages()).filter(m=>m.id!==id||m.author_id!==account.id));return {};}
 const client=await authClient();const {error}=await client!.from('community_messages').delete().eq('id',id).eq('author_id',account.id);
 return {error:error?'Could not delete this message. Please try again.':undefined};
}
export async function reactToMessage(id:string,reaction:ReactionType,enabled:boolean){
 const account=await getAccount();if(!account?.email_verified)return {error:'Sign in to react.'};
 if(!uuid(id)||!reactionTypes.includes(reaction)||typeof enabled!=='boolean')return {error:'Choose a valid reaction.'};
 if(account.test_mode){
  const messages=await testMessages();const message=messages.find(m=>m.id===id);if(!message)return {error:'Message unavailable.'};
  if(!communityPermissions(account.role==='student'||account.role==='faculty'?'college':'normal',message.space as CommunitySpace).canRead)return {error:'This test role cannot access this conversation.'};
  const reactions=message.reactions||[];let item=reactions.find(r=>r.reaction===reaction);if(!item){item={reaction,count:0,mine:false};reactions.push(item);}
  item.count+=Number(enabled)-Number(item.mine);item.mine=enabled;message.reactions=reactions.filter(r=>r.count>0);await storeTestMessages(messages);return {};
 }
 const client=await authClient();const {error}=await client!.rpc('set_message_reaction',{target:id,kind:reaction,enabled});return {error:error?'Reaction could not be saved. Please try again.':undefined};
}
export async function voteInPoll(id:string,option:number){
 const account=await getAccount();if(!account?.email_verified)return {error:'Sign in to vote.'};
 if(!uuid(id)||!Number.isInteger(option)||option< -1||option>3)return {error:'Choose a valid poll option.'};
 if(account.test_mode){
  const messages=await testMessages();const message=messages.find(m=>m.id===id);if(!message?.poll||option>=message.poll.options.length)return {error:'Poll unavailable.'};
  if(!communityPermissions(account.role==='student'||account.role==='faculty'?'college':'normal',message.space as CommunitySpace).canRead)return {error:'This test role cannot access this conversation.'};
  const votes=message.votes||[];for(const vote of votes){if(vote.mine){vote.count--;vote.mine=false;}}
  if(option>=0){let vote=votes.find(v=>v.option===option);if(!vote){vote={option,count:0,mine:false};votes.push(vote);}vote.count++;vote.mine=true;}
  message.votes=votes.filter(v=>v.count>0);await storeTestMessages(messages);return {};
 }
 const client=await authClient();const {error}=await client!.rpc('set_poll_vote',{target:id,choice:option});return {error:error?'Vote could not be saved. Please try again.':undefined};
}
async function testMessages():Promise<ChatMessage[]>{
 try{const data=JSON.parse(Buffer.from((await cookies()).get('cr_test_messages')?.value||'W10=','base64').toString('utf8'));return Array.isArray(data)?data:[];}catch{return [];}
}
async function storeTestMessages(messages:ChatMessage[]){
 let encoded=Buffer.from(JSON.stringify(messages)).toString('base64');while(encoded.length>3200&&messages.length){messages.shift();encoded=Buffer.from(JSON.stringify(messages)).toString('base64');}
 (await cookies()).set('cr_test_messages',encoded,{httpOnly:true,sameSite:'lax',path:'/',maxAge:86400});
}
