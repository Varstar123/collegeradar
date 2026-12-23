'use server';
import {communityCan} from '@/lib/community-permissions';
import {localTestingAllowed} from '@/lib/auth/testing';
import {mutateLocalAdminState,readLocalAdminState} from '@/lib/local-admin-store';
import {accountQuery} from '@/lib/neon/database';
import {suggestionStatuses,type Suggestion,rankSuggestions} from '@/lib/suggestions';
import {authClient,getAccount} from '@/lib/auth/server';
type Result={error?:string};
export async function listSuggestions():Promise<{suggestions:Suggestion[];error?:string}>{
 if(await localTestingAllowed()){const account=await getAccount(),state=await readLocalAdminState();return {suggestions:rankSuggestions(state.suggestions.filter(row=>!state.removed_suggestions.includes(row.id)).map(({author_id:_,...row})=>{const votes=Object.values(state.suggestion_votes[row.id]??{}),upvotes=votes.filter(value=>value===1).length,downvotes=votes.filter(value=>value===-1).length;return {...row,upvotes,downvotes,score:upvotes-downvotes,my_vote:account?state.suggestion_votes[row.id]?.[account.id]??0:0};}))};}
 const client=await authClient();
 if(!client)return {suggestions:[],error:'The suggestion box is being set up. Please try again later.'};
 const {data,error}=await client.rpc('ranked_suggestions');
 return {suggestions:(data||[]) as Suggestion[],error:error?'Suggestions could not be loaded. Please try again.':undefined};
}
export async function createSuggestion(body:string):Promise<Result>{
 const account=await getAccount();if(!communityCan(account,'post','suggestions'))return {error:'Your account cannot share ideas right now.'};if(!account)return {error:'Sign in first.'};
 if(typeof body!=='string' || body.trim().length<5 || body.trim().length>2000)return {error:'Describe your idea in 5–2,000 characters.'};
 if(account.test_mode){await mutateLocalAdminState(state=>{state.suggestions.push({id:crypto.randomUUID(),author_id:account.id,author_name:account.display_name,body:body.trim(),created_at:new Date().toISOString(),upvotes:0,downvotes:0,score:0,my_vote:0,status:'submitted',admin_reply:''});});return {};}
 const client=await authClient();const {error}=await client!.from('community_suggestions').insert({body:body.trim()});
 return {error:error?'Your idea could not be posted. Wait a few seconds and try again.':undefined};
}
export async function voteSuggestion(id:string,value:number):Promise<Result>{
 const account=await getAccount();if(!communityCan(account,'vote','suggestions'))return {error:'Your account cannot vote right now.'};if(!account)return {error:'Sign in first.'};
 if(typeof id!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)||![-1,0,1].includes(value))return {error:'Choose a valid vote.'};
 if(account.test_mode)return mutateLocalAdminState(state=>{if(!state.suggestions.some(row=>row.id===id)||state.removed_suggestions.includes(id))return {error:'Suggestion unavailable.'};const votes=state.suggestion_votes[id]??{};if(value===0)delete votes[account.id];else votes[account.id]=value;state.suggestion_votes[id]=votes;return {};});
 const client=await authClient();const {error}=await client!.rpc('set_suggestion_vote',{target:id,choice:value});
 return {error:error?'Your vote could not be saved. Please try again.':undefined};
}

export async function setSuggestionStatus(id:string,status:string,response:string):Promise<Result>{
 const account=await getAccount();if(!account||!communityCan(account,'moderate','suggestions'))return {error:'Administrator required.'};
 if(!/^[0-9a-f-]{36}$/.test(id)||!suggestionStatuses.includes(status as typeof suggestionStatuses[number])||typeof response!=='string'||response.length>1000||(status==='declined'&&response.trim().length<5))return {error:'Choose a status and explain declined ideas.'};
 if(account.test_mode)return mutateLocalAdminState(state=>{const row=state.suggestions.find(row=>row.id===id);if(!row)return {error:'Suggestion unavailable.'};row.status=status as typeof suggestionStatuses[number];row.admin_reply=response.trim();return {};});
 try{await accountQuery('SELECT public.community_suggestion_status($1,$2,$3)',[id,status,response],account.id);return {};}catch{return {error:'Suggestion status could not be saved.'};}
}
