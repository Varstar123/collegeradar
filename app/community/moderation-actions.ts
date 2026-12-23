'use server';
import {getAccount} from '@/lib/auth/server';
import {communityCan,communityRestricted} from '@/lib/community-permissions';
import {accountQuery} from '@/lib/neon/database';
import {mutateLocalAdminState,readLocalAdminState} from '@/lib/local-admin-store';
import type {Report,ReportReason,ReportTarget,Decision,Appeal} from '@/lib/community-moderation';
import {canReadCommunityEvent} from '@/lib/community-event-access';
import {revalidatePath} from 'next/cache';
type Result={error?:string;success?:boolean};
const uuid=(id:string)=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
const reasonValues=['spam','harassment','misleading','privacy','other'];
async function rpc(name:string,args:unknown[]):Promise<Result>{
 const account=await getAccount();if(!account)return {error:'Sign in first.'};
 try{const calls:Record<string,string>={report:'SELECT public.community_report($1,$2,$3,$4)',reportEvent:'SELECT public.community_report_event($1,$2,$3)',decide:'SELECT public.community_decide_report($1,$2,$3)',appeal:'SELECT public.community_appeal($1,$2)',resolve:'SELECT public.community_resolve_appeal($1,$2,$3)'};await accountQuery(calls[name],args,account.id);revalidatePath('/community');revalidatePath('/colleges/geck');return {success:true};}
 catch(error){return {error:(error as {code?:string}).code==='P0001'?(error as Error).message:'The moderation request could not be saved. Please retry.'};}
}
export async function reportContent(kind:ReportTarget,id:string,reason:ReportReason,detail:string):Promise<Result>{
 const account=await getAccount();if(!account?.email_verified||communityRestricted(account,'suspend'))return {error:'Sign in with an active confirmed account to report content.'};
 if(!['message','review','suggestion','event'].includes(kind)||!uuid(id)||!reasonValues.includes(reason)||typeof detail!=='string'||detail.length>1000)return {error:'Check the report reason and description.'};
 if(!account.test_mode)return kind==='event'?rpc('reportEvent',[id,reason,detail]):rpc('report',[kind,id,reason,detail]);
 return mutateLocalAdminState(state=>{
  const existing=state.reports.find(row=>row.reporter_id===account.id&&row.target_id===id&&row.target_kind===kind);if(existing)return {success:true};
  if(state.reports.filter(row=>row.reporter_id===account.id&&Date.parse(row.created_at)>Date.now()-3600000).length>=10)return {error:'Please wait before submitting more reports.'};
  const message=kind==='message'?state.messages.find(row=>row.id===id&&!state.removed_messages.includes(id)):undefined;
  const review=kind==='review'?state.college_reviews.find(row=>row.id===id&&!state.removed_reviews.includes(id)):undefined;
  if(message&&!communityCan(account,'read',message.space as 'global'))return {error:'Content is unavailable.'};
  const suggestion=kind==='suggestion'?state.suggestions.find(row=>row.id===id&&!state.removed_suggestions.includes(id)):undefined;
  const event=kind==='event'?state.events.find(row=>row.id===id&&canReadCommunityEvent(account,row)):undefined;
  const target=message??review??suggestion??event;if(!target)return {error:'Content is unavailable.'};
  state.reports.push({id:crypto.randomUUID(),reporter_id:account.id,subject_id:target.author_id,target_kind:kind,target_id:id,reason,detail,status:'open',evidence:event?{body:event.description,title:event.title}:{body:(target as {body:string}).body},evidence_expires_at:new Date(Date.now()+30*86400000).toISOString(),created_at:new Date().toISOString()});return {success:true};
 });
}
export async function moderationInbox():Promise<{reports:Report[];appeals:Appeal[]}>{
 const account=await getAccount();if(!account||!communityCan(account,'moderate','global'))throw Error('Administrator required.');
 if(account.test_mode){const state=await readLocalAdminState();return {reports:state.reports.slice(-100).reverse().map(({reporter_id:_,subject_id:__,evidence_expires_at,...row})=>({...row,evidence:Date.parse(evidence_expires_at)>Date.now()?row.evidence:null})),appeals:state.appeals.map(row=>({...row,...{action:state.decisions.find(item=>item.id===row.decision_id)?.action}}))};}
 const {rows}=await accountQuery('SELECT public.community_moderation_inbox() AS data',[],account.id);return rows[0].data;
}
export async function decideReport(id:string,action:Decision['action'],reason:string):Promise<Result>{
 const account=await getAccount();if(!account||!communityCan(account,'moderate','global'))return {error:'Administrator required.'};
 if(!uuid(id)||!['dismiss','hide','restore','warn','mute','suspend'].includes(action)||typeof reason!=='string'||reason.trim().length<5||reason.length>500)return {error:'Choose a decision and give a reason of 5–500 characters.'};
 if(!account.test_mode)return rpc('decide',[id,action,reason]);
 return mutateLocalAdminState(state=>{
  const report=state.reports.find(row=>row.id===id);if(!report)return {error:'Report not found.'};
  const subject=state.users.find(row=>row.id===report.subject_id);if(['mute','suspend'].includes(action)&&(!subject||subject.kind==='admin'||subject.id===account.id))return {error:'This account cannot be restricted here.'};
  const decisionId=crypto.randomUUID();
  if(action==='hide'||action==='restore'){state.moderation_versions[`${report.target_kind}:${report.target_id}`]=decisionId;if(report.target_kind==='event'){const event=state.events.find(row=>row.id===report.target_id);if(event)event.moderation_hidden=action==='hide';}else{const key=report.target_kind==='message'?'removed_messages':report.target_kind==='review'?'removed_reviews':'removed_suggestions';state[key]=state[key].filter(item=>item!==report.target_id);if(action==='hide')state[key].push(report.target_id);}}
  const expires=action==='mute'?new Date(Date.now()+86400000).toISOString():action==='suspend'?new Date(Date.now()+7*86400000).toISOString():null;
  if(subject&&expires){if(action==='mute')subject.community_muted_until=expires;else subject.community_suspended_until=expires;subject.community_access_version=(subject.community_access_version??1)+1;}
  state.decisions.push({id:decisionId,report_id:id,subject_id:report.subject_id,action,reason,expires_at:expires,created_at:new Date().toISOString()});report.status='resolved';return {success:true};
 });
}
export async function ownModerationNotices():Promise<{decisions:Decision[];appeals:Appeal[]}>{
 const account=await getAccount();if(!account)return {decisions:[],appeals:[]};
 if(account.test_mode){const state=await readLocalAdminState();return {decisions:state.decisions.filter(row=>row.subject_id===account.id),appeals:state.appeals.filter(row=>row.author_id===account.id)};}
 const [decisions,appeals]=await Promise.all([accountQuery('SELECT id,report_id,subject_id,action,reason,expires_at,created_at FROM public.community_decisions WHERE subject_id=$1 ORDER BY created_at DESC LIMIT 50',[account.id],account.id),accountQuery('SELECT * FROM public.community_appeals WHERE author_id=$1 ORDER BY created_at DESC LIMIT 50',[account.id],account.id)]);return {decisions:decisions.rows,appeals:appeals.rows};
}
export async function submitAppeal(id:string,body:string):Promise<Result>{
 const account=await getAccount();if(!account||!uuid(id)||typeof body!=='string'||body.trim().length<10||body.length>1500)return {error:'Sign in and explain your appeal in 10–1,500 characters.'};
 if(!account.test_mode)return rpc('appeal',[id,body]);
 return mutateLocalAdminState(state=>{if(!state.decisions.some(row=>row.id===id&&row.subject_id===account.id))return {error:'Decision not found.'};if(!state.appeals.some(row=>row.decision_id===id))state.appeals.push({id:crypto.randomUUID(),decision_id:id,author_id:account.id,body,status:'open',response:null,created_at:new Date().toISOString()});return {success:true};});
}
export async function resolveAppeal(id:string,overturn:boolean,reason:string):Promise<Result>{
 const account=await getAccount();if(!account||!communityCan(account,'moderate','global')||!uuid(id)||typeof overturn!=='boolean'||typeof reason!=='string'||reason.trim().length<5||reason.length>500)return {error:'Administrator decision and reason required.'};
 if(!account.test_mode)return rpc('resolve',[id,overturn,reason]);
 return mutateLocalAdminState(state=>{const appeal=state.appeals.find(row=>row.id===id&&row.status==='open');if(!appeal)return {error:'Open appeal not found.'};const decision=state.decisions.find(row=>row.id===appeal.decision_id)!;const subject=state.users.find(row=>row.id===decision.subject_id);const report=state.reports.find(row=>row.id===decision.report_id);if(overturn){if(decision.action==='mute'&&subject?.community_muted_until===decision.expires_at)subject.community_muted_until=null;if(decision.action==='suspend'&&subject?.community_suspended_until===decision.expires_at)subject.community_suspended_until=null;if(subject)subject.community_access_version=(subject.community_access_version??1)+1;if(decision.action==='hide'&&report&&state.moderation_versions[`${report.target_kind}:${report.target_id}`]===decision.id){if(report.target_kind==='event'){const event=state.events.find(row=>row.id===report.target_id);if(event)event.moderation_hidden=false;}else{const key=report.target_kind==='message'?'removed_messages':report.target_kind==='review'?'removed_reviews':'removed_suggestions';state[key]=state[key].filter(value=>value!==report.target_id);}}}appeal.status=overturn?'overturned':'upheld';appeal.response=reason;return {success:true};});
}
