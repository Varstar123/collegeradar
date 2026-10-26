'use server';
import { cookies } from 'next/headers';
import { authClient, getAccount } from '@/lib/auth/server';
import { testAccount } from '@/lib/auth/testing';
import { rankSuggestions, type Suggestion } from '@/lib/suggestions';
type Result={error?:string};
async function testSuggestions():Promise<Suggestion[]>{
 try {const data=JSON.parse(Buffer.from((await cookies()).get('cr_test_suggestions')?.value||'W10=','base64').toString('utf8'));return Array.isArray(data)?data:[];}catch{return [];}
}
async function storeTestSuggestions(items:Suggestion[]):Promise<boolean>{
 const encoded=Buffer.from(JSON.stringify(items)).toString('base64');
 if(encoded.length>3200)return false;
 (await cookies()).set('cr_test_suggestions',encoded,{httpOnly:true,sameSite:'lax',path:'/',maxAge:86400});return true;
}
export async function listSuggestions():Promise<{suggestions:Suggestion[];error?:string}>{
 if(await testAccount())return {suggestions:rankSuggestions(await testSuggestions())};
 const client=await authClient();
 if(!client)return {suggestions:[],error:'The suggestion box is being set up. Please try again later.'};
 const {data,error}=await client.rpc('ranked_suggestions');
 return {suggestions:(data||[]) as Suggestion[],error:error?'Suggestions could not be loaded. Please try again.':undefined};
}
export async function createSuggestion(body:string):Promise<Result>{
 const account=await getAccount();if(!account?.email_verified)return {error:'Sign in to share an idea.'};
 if(typeof body!=='string' || body.trim().length<5 || body.trim().length>2000)return {error:'Describe your idea in 5–2,000 characters.'};
 if(account.test_mode){
  const items=await testSuggestions();
  const next:Suggestion={id:crypto.randomUUID(),body:body.trim(),author_name:account.display_name,created_at:new Date().toISOString(),upvotes:0,downvotes:0,score:0,my_vote:0};
  if(!await storeTestSuggestions([...items,next]))return {error:'This test browser is full. Use shorter ideas or log out to clear test suggestions.'};
  return {};
 }
 const client=await authClient();const {error}=await client!.from('community_suggestions').insert({body:body.trim()});
 return {error:error?'Your idea could not be posted. Wait a few seconds and try again.':undefined};
}
export async function voteSuggestion(id:string,value:number):Promise<Result>{
 const account=await getAccount();if(!account?.email_verified)return {error:'Sign in to vote on suggestions.'};
 if(typeof id!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)||![-1,0,1].includes(value))return {error:'Choose a valid vote.'};
 if(account.test_mode){
  const items=await testSuggestions();const idea=items.find(item=>item.id===id);if(!idea)return {error:'This suggestion is no longer available.'};
  idea.upvotes+=Number(value===1)-Number(idea.my_vote===1);idea.downvotes+=Number(value===-1)-Number(idea.my_vote===-1);idea.my_vote=value;idea.score=idea.upvotes-idea.downvotes;
  if(!await storeTestSuggestions(items))return {error:'The test vote could not be saved.'};return {};
 }
 const client=await authClient();const {error}=await client!.rpc('set_suggestion_vote',{target:id,choice:value});
 return {error:error?'Your vote could not be saved. Please try again.':undefined};
}
