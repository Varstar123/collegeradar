'use server';
import {getAccount} from '@/lib/auth/server';
import {localTestingAllowed} from '@/lib/auth/testing';
import {communityCan} from '@/lib/community-permissions';
import {accountQuery} from '@/lib/neon/database';
import {mutateLocalAdminState,readLocalAdminState} from '@/lib/local-admin-store';
import {questionTags,type Question} from '@/lib/community-questions';
import type {CommunitySpace} from '@/lib/community-permissions';
const uuid=(id:string)=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
type Cursor={created_at:string;id:string};
type Result={error?:string;id?:string};
export async function questionFeed(query='',tag='',before:Cursor|null=null,selected:string|null=null):Promise<{questions:Question[];hasMore:boolean;error?:string}>{
 if(typeof query!=='string'||query.length>100||typeof tag!=='string'||(tag&&!questionTags.includes(tag as Question['tag']))||(selected&&!uuid(selected))||(before&&(!uuid(before.id)||!Number.isFinite(Date.parse(before.created_at)))))return {questions:[],hasMore:false,error:'Invalid question search.'};
 const account=await getAccount();
 if(await localTestingAllowed()){
  const state=await readLocalAdminState();
  const rows=state.topics.flatMap(topic=>{const root=state.messages.find(row=>row.id===topic.root_id);if(!root||state.removed_messages.includes(root.id))return [];const preference=account?state.topic_preferences[topic.id]?.[account.id]:null;const accepted=topic.accepted_message_id&&!state.removed_messages.includes(topic.accepted_message_id)?topic.accepted_message_id:null;return [{...topic,author_name:root.author_name,body:root.body.slice(topic.title.length+1),reply_count:state.messages.filter(row=>row.topic_id===topic.id&&row.id!==root.id&&!state.removed_messages.includes(row.id)).length,mine:topic.author_id===account?.id,saved:preference?.saved??false,following:preference?.following??false,accepted_message_id:accepted}];}).filter(row=>(!selected||row.id===selected)&&(!tag||row.tag===tag)&&(!query||`${row.title} ${row.body}`.toLowerCase().includes(query.toLowerCase()))&&(!before||row.created_at<before.created_at||(row.created_at===before.created_at&&row.id<before.id))).sort((a,b)=>b.created_at.localeCompare(a.created_at)||b.id.localeCompare(a.id));
  return {questions:rows.slice(0,20).map(({author_id:_,...row})=>row),hasMore:rows.length>20};
 }
 if(!process.env.DATABASE_URL)return {questions:[],hasMore:false,error:'Questions are unavailable right now.'};
 try{const {rows}=await accountQuery('SELECT * FROM public.community_question_feed($1,$2,$3,$4,$5)',[query,tag,before?.created_at??null,before?.id??null,selected],account?.id??null);return {questions:rows.slice(0,20).map(row=>({...row,body:row.body.startsWith(`${row.title}\n`)?row.body.slice(row.title.length+1):row.body})),hasMore:rows.length>20};}catch{return {questions:[],hasMore:false,error:'Questions could not load. Please retry.'};}
}
export async function createQuestion(title:string,body:string,tag:string,college:string|null=null):Promise<Result>{
 const account=await getAccount();if(!account||!communityCan(account,'post','global'))return {error:'Sign in with an active confirmed account to ask a question.'};
 if(typeof title!=='string'||title.trim().length<10||title.trim().length>140||typeof body!=='string'||body.trim().length<20||body.trim().length>1700||!questionTags.includes(tag as Question['tag'])||(college!==null&&(typeof college!=='string'||college.length>100)))return {error:'Use a title of 10–140 characters, details of 20–1,700 characters and a valid topic.'};
 if(account.test_mode)return mutateLocalAdminState(state=>{const id=crypto.randomUUID(),root=crypto.randomUUID(),created_at=new Date().toISOString();state.topics.push({id,root_id:root,author_id:account.id,title:title.trim(),tag:tag as Question['tag'],college_id:college,created_at,accepted_message_id:null});state.messages.push({id:root,author_id:account.id,author_name:account.display_name,author_role:account.account_kind??account.role,space:'global',body:`${title.trim()}\n${body.trim()}`,created_at,topic_id:id,thread_root_id:root});return {id};});
 try{const {rows}=await accountQuery('SELECT public.community_create_question($1,$2,$3,$4) AS id',[title,body,tag,college],account.id);return {id:rows[0].id};}catch(error){return {error:(error as {code?:string}).code==='P0001'?(error as Error).message:'Your question could not be saved.'};}
}
export async function questionPreference(id:string,saved:boolean,following:boolean):Promise<Result>{
 const account=await getAccount();if(!account?.email_verified||!communityCan(account,'read','global')||!uuid(id)||typeof saved!=='boolean'||typeof following!=='boolean')return {error:'Sign in to save or follow a question.'};
 if(account.test_mode)return mutateLocalAdminState(state=>{const topic=state.topics.find(row=>row.id===id&&!state.removed_messages.includes(row.root_id));if(!topic)return {error:'Question unavailable.'};const preferences=state.topic_preferences[id]??{};preferences[account.id]={saved,following};state.topic_preferences[id]=preferences;return {};});
 try{await accountQuery('SELECT public.community_question_preference($1,$2,$3)',[id,saved,following],account.id);return {};}catch{return {error:'The preference could not be saved.'};}
}
export async function chooseQuestionAnswer(id:string,answer:string|null):Promise<Result>{
 const account=await getAccount();if(!account||!communityCan(account,'post','global')||!uuid(id)||(answer!==null&&!uuid(answer)))return {error:'An active account and valid question are required.'};
 if(account.test_mode)return mutateLocalAdminState(state=>{const topic=state.topics.find(row=>row.id===id&&!state.removed_messages.includes(row.root_id));if(!topic||(topic.author_id!==account.id&&account.role!=='admin'))return {error:'Only the question author or an administrator can choose an answer.'};if(answer&&!state.messages.some(row=>row.id===answer&&row.topic_id===id&&row.id!==topic.root_id&&!state.removed_messages.includes(row.id)))return {error:'Choose a visible reply.'};topic.accepted_message_id=answer;return {};});
 try{await accountQuery('SELECT public.community_question_answer($1,$2)',[id,answer],account.id);return {};}catch{return {error:'The helpful answer could not be updated.'};}
}
