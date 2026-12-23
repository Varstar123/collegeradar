import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {Pool} from 'pg';
const branch=process.argv[2];
if(!branch?.startsWith('verify-community-'))throw Error('Supply an isolated verify-community-* Neon branch.');
const output=execFileSync(process.execPath,[`${process.env.APPDATA}/npm/node_modules/neon/dist/index.js`,'connection-string',branch,'--no-analytics'],{encoding:'utf8',stdio:['ignore','pipe','pipe']});
const pool=new Pool({connectionString:output.match(/postgres(?:ql)?:\/\/[^\s]+/)[0].replace('sslmode=require','sslmode=verify-full'),max:1});
const db=await pool.connect();
async function scoped(id,sql,args=[]){await db.query("SELECT set_config('cr.account_id',$1,true)",[id||'']);await db.query(`SET LOCAL ROLE ${id?'authenticated':'anon'}`);try{return await db.query(sql,args);}finally{await db.query('RESET ROLE');}}
async function denied(id,sql,args=[]){await db.query('SAVEPOINT denial');let failed=false;try{await scoped(id,sql,args);}catch{failed=true;await db.query('ROLLBACK TO SAVEPOINT denial');}await db.query('RELEASE SAVEPOINT denial');assert(failed,'Expected authorization/validation denial');}
try{
 await db.query('BEGIN');
 if(!(await db.query("SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='community_messages' AND column_name='mentioned_colleges'")).rowCount)await db.query(readFileSync('neon/migrations/application/202612230001_college_mentions.sql','utf8'));
 const actors={};for(const name of ['sender','recipient','other','unverified','muted','suspended']){
 const id=randomUUID();actors[name]=id;
 await db.query("INSERT INTO auth.users(id,external_id,email,email_confirmed_at,raw_user_meta_data) VALUES($1,$2,$3,$4,'{}')",[id,`mention-test-${id}`,`${id}@example.com`,name==='unverified'?null:new Date()]);
 await db.query("UPDATE public.profiles SET role='student',college_id=$2,community_muted_until=$3,community_suspended_until=$4 WHERE id=$1",[id,name==='other'?'cet':'geck',name==='muted'?new Date(Date.now()+60000):null,name==='suspended'?new Date(Date.now()+60000):null]);
 }
 const insert="INSERT INTO public.community_messages(space,body,mentioned_colleges) VALUES('intercollege','Mention verification',$1) RETURNING id";
 for(const name of ['unverified','muted','suspended'])await denied(actors[name],insert,[['geck']]);
 await denied(null,insert,[['geck']]);
 await denied(actors.sender,insert,[['missing-college']]);
 await denied(actors.sender,insert,[['geck','cet','geck','cet']]);
 const id=(await scoped(actors.sender,insert,[['geck']])).rows[0].id;
 await denied(actors.sender,insert,[['cet']]);
 const receipt='INSERT INTO public.community_mention_reads(user_id,message_id) VALUES($1,$2)';
 await denied(actors.other,receipt,[actors.other,id]);
 await denied(actors.unverified,receipt,[actors.unverified,id]);
 await denied(actors.suspended,receipt,[actors.suspended,id]);
 await denied(actors.recipient,receipt,[actors.sender,id]);
 await scoped(actors.recipient,receipt,[actors.recipient,id]);
 assert.equal((await scoped(actors.other,'SELECT * FROM public.community_mention_reads')).rowCount,0);
 assert.equal((await scoped(actors.recipient,'SELECT * FROM public.community_mention_reads')).rowCount,1);
 await db.query('UPDATE public.community_messages SET moderation_hidden=true WHERE id=$1',[id]);
 assert.equal((await scoped(actors.recipient,'SELECT id FROM public.community_messages WHERE id=$1',[id])).rowCount,0);
 console.log('PASS: mention validation, cooldown, unverified/muted/suspended denial, recipient isolation, forged receipts, and hidden-message access. All fixtures rolled back.');
}finally{await db.query('ROLLBACK');db.release();await pool.end();}
