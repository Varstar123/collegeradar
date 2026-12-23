import {NextRequest,NextResponse} from 'next/server';
import {randomBytes} from 'node:crypto';
import {withAttempt} from '@/lib/engineering-exam/storage';
import {ExamError,expire,results,snapshot,transition,type Action} from '@/lib/engineering-exam/engine';
import {getAccount} from '@/lib/auth/server';

export const runtime='nodejs';
const cookieName='cr_engineering_attempt';
const reply=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
export async function GET(request:NextRequest){
 const token=request.cookies.get(cookieName)?.value;const tab=request.nextUrl.searchParams.get('tab')??'';
 if(!token||!/^[a-f0-9]{64}$/.test(token))return reply(snapshot(null,Date.now(),tab));
 try{return await withAttempt(token,(attempt,now)=>{if(attempt)expire(attempt,now);return {attempt,value:reply(snapshot(attempt,now,tab))};});}
 catch{return reply({error:'Saved progress is unavailable. Please retry shortly.'},503);}
}
export async function POST(request:NextRequest){
 if(request.headers.get('origin')!==request.nextUrl.origin||!request.headers.get('content-type')?.startsWith('application/json'))return reply({error:'Refresh the exam page and try again.'},403);
 if(Number(request.headers.get('content-length')||0)>16384)return reply({error:'Request is too large.'},413);
 let input:Action;
 try{const raw=await request.text();if(raw.length>16384)return reply({error:'Request is too large.'},413);input=JSON.parse(raw);if(!input||typeof input!=='object'||typeof input.action!=='string'||typeof input.tab!=='string')throw new Error();}catch{return reply({error:'Invalid exam request.'},400);}
 let token=request.cookies.get(cookieName)?.value;
 if(!token||!/^[a-f0-9]{64}$/.test(token)){if(input.action!=='start')return reply({error:'Start an attempt first.'},404);token=randomBytes(32).toString('hex');}
 try{
  const account=input.action==='results'?await getAccount():null;
  const response=await withAttempt(token,(previous,now)=>{
   // Expiration is committed even when an answer is rejected as stale or late.
   if(previous)expire(previous,now);
   try{
    const attempt=transition(previous,input,now);
    const extra=input.action==='results'?results(attempt,account?.id??null,Boolean(account?.email_verified)):{};
    return {attempt,value:reply({...snapshot(attempt,now,input.tab),...extra})};
   }catch(error){if(!(error instanceof ExamError))throw error;return {attempt:previous,value:reply({...snapshot(previous,now,input.tab),error:error.message},error.status)};}
  });
  response.cookies.set(cookieName,token,{httpOnly:true,secure:request.nextUrl.protocol==='https:',sameSite:'lax',path:'/',maxAge:7*86400});return response;
 }catch{return reply({error:'Could not save progress. Your current selection is still on this page. Please retry.'},503);}
}
