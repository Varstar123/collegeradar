import nextEnv from '@next/env';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {Pool} from 'pg';
import {createRealtimeClient,QueryRefreshController} from '@neon/realtime/client';
import {createRequire} from 'node:module';
const {encodeReply}=createRequire(import.meta.url)('next/dist/compiled/react-server-dom-turbopack/client.node');
nextEnv.loadEnvConfig(process.cwd());
const origin=process.env.NEON_TEST_APP_URL || 'http://localhost:3001';
const pool=new Pool({connectionString:process.env.DATABASE_URL_UNPOOLED.replace('sslmode=require','sslmode=verify-full'),max:2});
const email=`collegeradar-e2e-${Date.now()}@example.com`;
const password=randomBytes(24).toString('base64url');
const jar=new Map();
let userId,accountId,realtime,renewal,renewalError;
const manifest=JSON.parse(await readFile('.next/server/server-reference-manifest.json','utf8'));
async function request(path,options={}){
 const response=await fetch(origin+path,{...options,redirect:'manual',headers:{origin,cookie:[...jar].map(([k,v])=>`${k}=${v}`).join('; '),...options.headers}});
 for(const cookie of response.headers.getSetCookie()){const pair=cookie.split(';')[0];const index=pair.indexOf('=');jar.set(pair.slice(0,index),pair.slice(index+1));}
 return response;
}
async function auth(path,body){const r=await request('/api/auth/'+path,{method:body?'POST':'GET',headers:{'content-type':'application/json'},body:body?JSON.stringify(body):undefined});const data=await r.json();return {r,data};}
async function action(name,args,allowError=false){
 const entry=Object.entries(manifest.node).find(([,v])=>v.exportedName===name);
 assert.ok(entry,`Built action ${name}`);
 const body=await encodeReply(args);
 const worker=Object.keys(entry[1].workers).find(path=>path==='app/community/page') || Object.keys(entry[1].workers)[0];
 const route=worker==='app/page'?'/':worker.replace(/^app/,'').replace(/\/page$/,'');
 const r=await request(route,{method:'POST',headers:{...(typeof body==='string'?{'content-type':'text/plain;charset=UTF-8'}:{}),'next-action':entry[0]},body});
 const text=await r.text();
 const line=text.split('\n').find(line=>/^1:/.test(line));
 assert.ok(line,`${name} returned an action result (HTTP ${r.status})`);
 const result=JSON.parse(line.slice(2),(_,value)=>value==='$undefined'?undefined:value);
 if(result?.error&&!allowError)throw new Error(`${name}: ${result.error}`);
 return result;
}
function waitFor(subscription,predicate){
 return new Promise((resolve,reject)=>{
  const timeout=setTimeout(()=>{off();reject(new Error('Realtime update timed out'));},25000);
  const check=snapshot=>{if(snapshot.status==='error'){clearTimeout(timeout);off();reject(new Error(snapshot.error?.message||'Realtime error'));}else if(snapshot.data&&predicate(snapshot.data)){clearTimeout(timeout);off();resolve(snapshot.data);}};
  const off=subscription.onChange(check);
  queueMicrotask(()=>check(subscription.getSnapshot()));
 });
}
async function asAccount(sql,values=[]){
 const db=await pool.connect();try{await db.query('BEGIN');await db.query("SELECT set_config('cr.account_id',$1,true)",[accountId]);await db.query('SET LOCAL ROLE authenticated');const result=await db.query(sql,values);await db.query('COMMIT');return result;}catch(error){await db.query('ROLLBACK');throw error;}finally{db.release();}
}
try{
 const home=await request('/');assert.equal(home.status,200);assert.match(await home.text(),/CollegeRadar/);
 const directory=await fetch(process.env.NEON_FUNCTION_HELLO_BASE_URL,{headers:{'x-secret':process.env.NEON_FUNCTION_SECRET}});
 assert.equal(directory.status,200);assert.equal((await directory.json()).colleges.length,139);
 assert.equal((await fetch(process.env.NEON_FUNCTION_HELLO_BASE_URL)).status,401);
 console.log('PASS Functions: deployed directory returns 139 colleges; missing credential rejected (401); home HTTP 200.');
 assert.equal((await request('/api/community/live')).status,401);
 assert.equal((await request('/api/account')).status,401);
 assert.equal((await request('/account')).status,307);
 console.log('PASS Anonymous access: protected account redirects; live-query endpoint rejects (401).');
 const publicPreload=await request('/api/community/preload');assert.equal(publicPreload.status,200);assert.match(publicPreload.headers.get('cache-control'),/no-store/);const publicChats=await publicPreload.json();assert.equal(publicChats.key,'anonymous');assert.ok(publicChats.rooms.global);assert.ok(!publicChats.rooms.intercollege);console.log('PASS Anonymous chat preload excludes intercollege and disables shared HTTP caching.');
 const signupForm=new FormData();for(const [key,value] of Object.entries({email,password,name:'Temporary Neon check',account_kind:'student',requested_college:'Government Engineering College Kozhikode',admission_year:'2023',overlay:'true'}))signupForm.set(key,value);
 const signup=await action('authenticate',['signup',{},signupForm]);assert.equal(signup.verificationRequired,true);
 userId=(await pool.query('SELECT id FROM neon_auth."user" WHERE email=$1',[email])).rows[0]?.id;assert.ok(userId);
 console.log('PASS Auth: app signup form/action reached managed Neon Auth.');
 const verified=(await pool.query('SELECT "emailVerified" FROM neon_auth."user" WHERE id=$1',[userId])).rows[0]?.emailVerified;
 if(!verified){
  const unverified=await auth('sign-in/email',{email,password});assert.ok(unverified.r.status>=400,'Unverified password login must be rejected by Neon');
  const invalid=await auth('email-otp/verify-email',{email,otp:'not-a-code'});assert.ok(invalid.r.status>=400,'Invalid verification code must be rejected');
  const sent=await auth('email-otp/send-verification-otp',{email,type:'email-verification'});
  assert.equal(sent.r.status,200,'Verification-code endpoint');
  console.log('PASS OTP: signup enters code verification; unverified login and invalid code denied; resend accepted by managed provider. Inbox delivery still requires a real inbox.');
  if(process.argv.includes('--verified-fixture')){
   // Reserved example.com account created by THIS run only. Never disables
   // branch verification or changes an existing person's identity.
   await pool.query('UPDATE neon_auth."user" SET "emailVerified"=true WHERE id=$1 AND email=$2',[userId,email]);
   console.log('TEST FIXTURE: marked only this temporary example.com account verified. Email delivery/OTP completion are NOT proven by this run.');
  } else throw new Error('Run with --verified-fixture to test sessions using a temporary verified account; OTP completion needs a real inbox.');
 }
 await auth('sign-out',{});
 const loginForm=new FormData();for(const [key,value] of Object.entries({email,password,overlay:'true',return_intent:'assessment-results'}))loginForm.set(key,value);
 const login=await action('authenticate',['login',{},loginForm]);assert.equal(login.success,true);
 const session=await auth('get-session');assert.equal(session.data?.user?.id,userId);
 const account=await request('/account');assert.equal(account.status,307);assert.equal(new URL(account.headers.get('location'),origin).search,'?profile=open');
 const profileResponse=await request('/api/account');assert.equal(profileResponse.status,200);assert.match(profileResponse.headers.get('cache-control'),/no-store/);
 const profile=await profileResponse.json();assert.equal(profile.name,'Temporary Neon check');assert.equal(profile.email,email);
 const invalidPhoto=await action('saveProfilePhoto',['data:image/svg+xml;base64,PHN2Zy8+'],true);assert.ok(invalidPhoto.error);
 const photo='data:image/webp;base64,UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA';
 await action('saveProfilePhoto',[photo]);assert.equal((await (await request('/api/account')).json()).photo,photo);
 await action('saveProfilePhoto',[null]);assert.equal((await (await request('/api/account')).json()).photo,null);
 console.log('PASS Profile panel API: own account only, no-store, photo saved/reloaded/removed; SVG upload rejected; legacy account page redirects.');
 accountId=(await pool.query('SELECT id FROM auth.users WHERE external_id=$1',[userId])).rows[0]?.id;assert.ok(accountId);
 assert.equal((await pool.query('SELECT role FROM public.profiles WHERE id=$1',[accountId])).rows[0]?.role,'member','Self-described student must not acquire a student role');
 console.log('PASS Auth: password sign-in, session reload, verified server profile and profile panel API HTTP 200.');
 const bad=await auth('sign-in/email',{email,password:'deliberately-incorrect'});assert.ok(bad.r.status>=400);console.log('PASS Auth: incorrect password rejected.');
 const live=await request('/api/community/live');assert.equal(live.status,200);const config=await live.json();
 realtime=createRealtimeClient({url:config.url});const subscription=realtime.subscribe(config.messages);
 renewal=new QueryRefreshController({query:config.messages,subscription,
  refreshQuery:async()=>{const response=await request('/api/community/live');assert.equal(response.status,200);return (await response.json()).messages;},
  renewSubscription:query=>subscription.renew(query),onRefreshExhausted:error=>{renewalError=error;}});
 renewal.start();
 await waitFor(subscription,()=>true);
 const marker=`Temporary service verification ${Date.now()}`;
 await action('sendMessage',['global',marker,null,['Engineering','Design']]);
 const messages=await action('readMessages',['global']);
 const message=messages.messages.find(message=>message.body===marker);assert.ok(message);const messageId=message.id;
 await waitFor(subscription,rows=>rows.some(row=>row.id===messageId));
 assert.equal((await pool.query('SELECT author_id FROM public.community_messages WHERE id=$1',[messageId])).rows[0]?.author_id,accountId);
 console.log('PASS Postgres + Realtime: app action inserted a real message; read action returned it; live WebSocket received its ID.');
 await action('reactToMessage',[messageId,'thumbsup',true]);
 await action('voteInPoll',[messageId,0]);
 const interactions=await action('readMessages',['global']);const polled=interactions.messages.find(m=>m.id===messageId);
 assert.ok(polled.reactions.some(r=>r.mine&&r.count===1));assert.ok(polled.votes.some(v=>v.mine&&v.count===1));
 console.log('PASS Community: reactions and poll votes survive the Neon database round trip.');
 const preloadStart=performance.now();const preload=await (await request('/api/community/preload')).json();const preloadedMessage=preload.rooms.global.messages.find(m=>m.id===messageId);assert.ok(preloadedMessage);assert.ok(preloadedMessage.reactions.some(r=>r.mine));assert.ok(preloadedMessage.votes.some(v=>v.mine));assert.ok(!preload.rooms.intercollege);console.log(`PASS Real chat preload: message, reactions and poll votes loaded in ${Math.round(performance.now()-preloadStart)} ms; member excluded from intercollege.`);
 const denied=await action('sendMessage',['intercollege','Should never be stored',null,null],true);assert.ok(denied.error);
 const blockedSurvey=new FormData();for(const [k,v]of Object.entries({faculty:'7',classrooms:'8',campus_life:'9',attestation:'yes'}))blockedSurvey.set(k,v);
 for(const [role,kind] of [['faculty','faculty'],['member','alumni'],['member','parent'],['member','plus_two']]){
  await pool.query('UPDATE public.profiles SET role=$1,account_kind=$2,college_id=$3 WHERE id=$4',[role,kind,role==='faculty'?'geck':null,accountId]);
  assert.ok((await action('loadSurvey',[],true)).error);
  assert.ok((await action('saveSurvey',[{},blockedSurvey],true)).error);
  await assert.rejects(()=>asAccount('SELECT public.submit_college_survey($1::jsonb,true)',[JSON.stringify({faculty:7,classrooms:8,campus_life:9})]));
  const guestProfile=await (await request('/api/account')).json();
  if(['parent','plus_two'].includes(kind))assert.equal(guestProfile.college,null);
 }
 console.log('PASS Student-only survey: faculty, alumni, parent and guest denied by server actions AND database; guest profiles have no college.');
 await pool.query("UPDATE public.profiles SET account_kind='student' WHERE id=$1",[accountId]);
 await pool.query("UPDATE public.profiles SET role='student',college_id='geck' WHERE id=$1",[accountId]);
 await pool.query("UPDATE public.profiles SET student_verified_until=now()+interval '1 day' WHERE id=$1",[accountId]);
 const loadedSurvey=await action('loadSurvey',[]);assert.equal(loadedSurvey.college,'Government Engineering College Kozhikode');assert.deepEqual(loadedSurvey.ratings,{});
 const survey=new FormData();for(const [k,v]of Object.entries({faculty:'7',classrooms:'8',campus_life:'9',attestation:'yes'}))survey.set(k,v);
 assert.equal((await action('saveSurvey',[{},survey])).success,true);
 assert.equal((await pool.query('SELECT ratings FROM public.college_surveys WHERE student_id=$1',[accountId])).rows[0]?.ratings.faculty,7);
 assert.equal((await action('withdrawSurvey',[])).success,true);
 assert.equal((await pool.query('SELECT student_id FROM public.college_surveys WHERE student_id=$1',[accountId])).rowCount,0);
 console.log('PASS Permissions + surveys: ordinary member denied intercollege posting; temporary verified-student fixture can submit and withdraw its own survey.');
 assert.equal((await asAccount('SELECT id FROM public.profiles WHERE id<>$1',[accountId])).rowCount,0);
 const privateMessage=(await asAccount("INSERT INTO public.community_messages(space,college_id,body) VALUES('college','geck','Temporary private service verification') RETURNING id")).rows[0].id;
 await waitFor(subscription,rows=>rows.some(row=>row.id===privateMessage));
 await pool.query("UPDATE public.profiles SET role='member',college_id=null WHERE id=$1",[accountId]);
 await waitFor(subscription,rows=>!rows.some(row=>row.id===privateMessage));
 assert.equal((await asAccount('SELECT id FROM public.community_messages WHERE id=$1',[privateMessage])).rowCount,0);
 assert.ifError(renewalError);
 console.log('PASS Row security + live authorization: other profiles hidden; revoking college membership removes private change markers and denies private content.');
 await action('deleteCommunityMessage',[messageId]);
 assert.equal((await pool.query('SELECT id FROM public.community_messages WHERE id=$1',[messageId])).rowCount,0);
 const logoutStart=performance.now();
 await action('signOut',[]);
 console.log(`Logout action completed in ${Math.round(performance.now()-logoutStart)} ms.`);
 assert.equal((await auth('get-session')).data,null);assert.equal((await request('/api/community/live')).status,401);
 assert.equal((await request('/account')).status,307);
 console.log('PASS Auth: actual logout action clears the session, denies live queries, and protects the account page.');
 console.log('ALL NEON SERVICE CHECKS PASSED');
} finally {
 renewal?.stop();
 realtime?.close();
 userId??=(await pool.query('SELECT id FROM neon_auth."user" WHERE email=$1',[email])).rows[0]?.id;
 if(userId){
  accountId??=(await pool.query('SELECT id FROM auth.users WHERE external_id=$1',[userId])).rows[0]?.id;
  if(accountId){await pool.query('DELETE FROM public.community_messages WHERE author_id=$1',[accountId]);await pool.query('DELETE FROM public.community_suggestions WHERE author_id=$1',[accountId]);await pool.query('DELETE FROM auth.users WHERE id=$1',[accountId]);}
  await pool.query('DELETE FROM neon_auth.verification WHERE identifier LIKE $1',[`%${email}%`]);
  await pool.query('DELETE FROM neon_auth."user" WHERE id=$1 AND email=$2',[userId,email]);
  console.log('Cleaned up temporary verification account and content.');
 }
 await pool.end();
}
// React's Flight test encoder keeps a MessagePort alive; all database/socket
// cleanup above has finished before the verification process exits.
process.exit(0);
