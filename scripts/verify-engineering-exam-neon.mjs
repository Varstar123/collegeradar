// Deliberately requires an isolated branch; never edits production test data.
import assert from 'node:assert/strict';
import {execFileSync,spawn} from 'node:child_process';
import {createHash,randomUUID} from 'node:crypto';
import {Pool} from 'pg';
import nextEnv from '@next/env';
nextEnv.loadEnvConfig(process.cwd());
const branch=process.argv[2];
if(!(branch?.startsWith('verify-engineering-')||branch?.startsWith('verify-community-release-')))throw new Error('Supply an isolated verify-engineering-* branch.');
const output=execFileSync(process.execPath,[`${process.env.APPDATA}/npm/node_modules/neon/dist/index.js`,'connection-string',branch,'--no-analytics'],{encoding:'utf8',stdio:['ignore','pipe','pipe']});
const url=output.match(/postgres(?:ql)?:\/\/[^\s]+/)[0];
const db=new Pool({connectionString:url.replace('sslmode=require','sslmode=verify-full'),max:2});
const port=8766,origin=`http://localhost:${port}`;
let cookie='',owner;
const server=spawn(process.execPath,['node_modules/next/dist/bin/next','start','--hostname','127.0.0.1','--port',String(port)],{env:{...process.env,DATABASE_URL:url,DATABASE_URL_UNPOOLED:url,COLLEGERADAR_TEST_MODE:'false'},stdio:'ignore'});
try{
 let ready=false;for(let i=0;i<100;i++){try{const r=await fetch(`${origin}/api/engineering-exam`);if(r.ok){ready=true;break;}}catch{}await new Promise(resolve=>setTimeout(resolve,200));}assert(ready,'Test server startup');
 const acl=await db.query("SELECT relrowsecurity,has_table_privilege('anon','public.engineering_exam_attempts','SELECT') AS anon_read,has_table_privilege('authenticated','public.engineering_exam_attempts','SELECT') AS auth_read FROM pg_class WHERE oid='public.engineering_exam_attempts'::regclass");
 assert(acl.rows[0].relrowsecurity);assert(!acl.rows[0].anon_read);assert(!acl.rows[0].auth_read);
 const tab=randomUUID();let state;
 async function send(action,fields={}){
  const response=await fetch(`${origin}/api/engineering-exam`,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},body:JSON.stringify({action,tab,revision:state?.attempt?.revision,...fields})});
  const set=response.headers.get('set-cookie');if(set){assert(set.includes('HttpOnly'));assert(set.includes('SameSite=lax'));cookie=set.split(';')[0];owner=createHash('sha256').update(cookie.split('=')[1]).digest('hex');}
  const body=await response.json();if(response.ok)state=body;return {response,body};
 }
 assert((await send('start')).response.ok);const id=state.attempt.id,deadline=state.attempt.deadline,question=state.attempt.current;
 assert((await send('save',{question,answer:1,marked:true})).response.ok);
 const row=await db.query('SELECT payload FROM public.engineering_exam_attempts WHERE owner_hash=$1',[owner]);assert.equal(row.rows[0].payload.answers[question],1);assert.equal(row.rows[0].payload.id,id);
 const resumed=await(await fetch(`${origin}/api/engineering-exam?tab=${tab}`,{headers:{Cookie:cookie}})).json();assert.equal(resumed.attempt.deadline,deadline);assert.equal(resumed.attempt.answers[question],1);assert(!('optionOrder'in resumed.attempt));
 const stale=await send('save',{revision:0,question,answer:3,marked:false});assert.equal(stale.response.status,409);
 const foreign=await(await fetch(`${origin}/api/engineering-exam?tab=${tab}`)).json();assert.equal(foreign.attempt,null);
 // Simulate passage of server time only on this branch's newly created test row.
 await db.query("UPDATE public.engineering_exam_attempts SET payload=jsonb_set(payload,'{deadline}',to_jsonb((extract(epoch FROM now())*1000-1000)::bigint)) WHERE owner_hash=$1",[owner]);
 const late=await send('save',{question,answer:3,marked:false});assert.equal(late.response.status,409);assert.equal(late.body.attempt.phase,'interests');assert.equal(late.body.attempt.answers[question],1);state=late.body;
 for(const q of state.questions.filter(q=>q.kind==='interest'))assert((await send('save',{question:q.id,answer:2,marked:false})).response.ok);
 assert((await send('finish')).response.ok);assert.equal(state.attempt.phase,'submitted');
 const guest=await send('results');assert(guest.response.ok&&guest.body.requiresLogin&&!guest.body.report);
 console.log('PASS Neon exam E2E: private RLS table; HttpOnly guest ownership; API → real Postgres save → reload; stale updates rejected; server deadline locks late answers; complete submission; anonymous report withheld.');
}finally{
 server.kill();if(owner)await db.query('DELETE FROM public.engineering_exam_attempts WHERE owner_hash=$1',[owner]);await db.end();
}
