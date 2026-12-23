import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {randomUUID} from 'node:crypto';
import {createRequire} from 'node:module';
import nextEnv from '@next/env';
import {Pool} from 'pg';
nextEnv.loadEnvConfig(process.cwd());
const require=createRequire(import.meta.url);const swc=require('next/dist/build/swc');await swc.loadBindings();
const pool=new Pool({connectionString:process.env.DATABASE_URL_UNPOOLED.replace('sslmode=require','sslmode=verify-full'),max:1});const db=await pool.connect();
async function scoped(text,values,accountId){
 await db.query("SELECT set_config('cr.account_id',$1,true)",[accountId||'']);await db.query(`SET LOCAL ROLE ${accountId?'authenticated':'anon'}`);
 try{return await db.query(text,values);}finally{await db.query('RESET ROLE');}
}
const module={exports:{}};const code=swc.transformSync(fs.readFileSync('lib/community-preload-reader.ts','utf8'),{filename:'community-preload-reader.ts',jsc:{parser:{syntax:'typescript'},target:'es2022'},module:{type:'commonjs'}}).code;
vm.runInNewContext(code,{module,exports:module.exports,require:name=>name==='server-only'?{}:{accountQuery:scoped}});
const {readPreloadedMessages}=module.exports;
try{
 await db.query('BEGIN');const student=randomUUID(),member=randomUUID();
 for(const id of [student,member])await db.query(`INSERT INTO auth.users(id,external_id,email,email_confirmed_at,raw_user_meta_data) VALUES($1,$2,$3,now(),'{}')`,[id,`preload-test-${id}`,`preload-${id}@example.com`]);
 await db.query("UPDATE public.profiles SET role='student',college_id='geck' WHERE id=$1",[student]);
 const poll=(await scoped(`INSERT INTO public.community_messages(space,body,poll) VALUES('global','Temporary preload poll','{"options":["One","Two"]}') RETURNING id`,[],student)).rows[0].id;
 await db.query("UPDATE public.community_messages SET created_at=now()-interval '4 seconds' WHERE id=$1",[poll]);
 const reply=(await scoped("INSERT INTO public.community_messages(space,body,reply_to) VALUES('global','Temporary preload reply',$1) RETURNING id",[poll],member)).rows[0].id;
 const privateMessage=(await scoped("INSERT INTO public.community_messages(space,body) VALUES('intercollege','Temporary private preload') RETURNING id",[],student)).rows[0].id;
 await scoped("SELECT public.set_message_reaction($1,'heart',true)",[poll],member);await scoped('SELECT public.set_poll_vote($1,0)',[poll],member);
 const started=performance.now();const mine=await readPreloadedMessages(member,['global','intercollege']);
 const message=mine.global.messages.find(message=>message.id===poll);assert.ok(message.reactions.some(row=>row.mine&&row.count===1));assert.ok(message.votes.some(row=>row.mine&&row.count===1));assert.equal(mine.global.messages.find(message=>message.id===reply).reply.id,poll);assert.equal(mine.intercollege.messages.length,0);
 console.log(`PASS single-query preload: messages, original reply, reactions and poll votes; unauthorized intercollege excluded (${Math.round(performance.now()-started)} ms).`);
 const studentChats=await readPreloadedMessages(student,['intercollege']);assert.ok(studentChats.intercollege.messages.some(message=>message.id===privateMessage));
 const publicChats=await readPreloadedMessages(null,['global','intercollege']);assert.equal(publicChats.intercollege.messages.length,0);assert.equal(publicChats.global.messages.find(message=>message.id===poll).reactions[0].mine,false);
 console.log('PASS student private access, anonymous RLS and viewer-specific reaction flags. All fixtures rolled back.');
}finally{await db.query('ROLLBACK');db.release();await pool.end();}
