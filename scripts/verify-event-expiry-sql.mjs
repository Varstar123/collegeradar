import {applyVerificationMigration} from './verification-migration.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {randomUUID} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {Pool} from 'pg';
const branch=process.argv[2];assert(branch?.startsWith('verify-community-'),'Use an isolated branch');
const output=execFileSync(process.execPath,[`${process.env.APPDATA}/npm/node_modules/neon/dist/index.js`,'connection-string',branch,'--no-analytics'],{encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:20000});
const pool=new Pool({connectionString:output.match(/postgres(?:ql)?:\/\/[^\s]+/)[0].replace('sslmode=require','sslmode=verify-full'),max:1,connectionTimeoutMillis:10000,statement_timeout:15000}),db=await pool.connect();
try{
 await db.query('BEGIN');
 for(const file of ['202610310001_optional_event_time.sql','202610310002_event_card_actions.sql','202610310003_event_description_limit.sql','202610310004_event_title_limit.sql','202610310005_expired_event_cleanup.sql'])await applyVerificationMigration(db,file);
 const actor=randomUUID(),old=randomUUID(),future=randomUUID(),exclusive=randomUUID(),shared=randomUUID();
 await db.query("INSERT INTO auth.users(id,external_id,email,email_confirmed_at,raw_user_meta_data) VALUES($1,$2,$3,now(),'{}')",[actor,`event-expiry-${actor}`,`${actor}@example.com`]);
 await db.query("UPDATE public.profiles SET role='student',college_id='geck' WHERE id=$1",[actor]);
 for(const image of [exclusive,shared])await db.query("INSERT INTO public.community_poster_assets(id,author_id,object_key,alt,width,height,byte_size,ready) VALUES($1,$2,$3,'Expiry test image',600,400,1000,true)",[image,actor,`expiry/${image}.webp`]);
 for(const [id,poster] of [[old,exclusive],[future,shared]])await db.query("INSERT INTO public.community_events(id,author_id,college_id,title,description,organizer,venue,starts_at,ends_at,audience,poster_id,status,published_at) VALUES($1,$2,'geck','Temporary expiry event','Temporary test event description','Test team','Test venue',now()-interval '2 hours',now()+interval '1 hour','public',$3,'published',now())",[id,actor,poster]);
 await db.query('INSERT INTO public.community_event_images VALUES($1,$2,0),($1,$3,1),($4,$3,0)',[old,exclusive,shared,future]);
 await db.query('INSERT INTO public.community_event_saves(event_id,author_id) VALUES($1,$2)',[old,actor]);
 await db.query("INSERT INTO public.community_event_reactions VALUES($1,$2,'heart')",[old,actor]);
 await db.query("INSERT INTO public.community_event_revisions(event_id,actor_id,action,snapshot) VALUES($1,$2,'save','{}')",[old,actor]);
 await db.query("INSERT INTO public.community_reports(reporter_id,target_kind,target_id,reason,evidence) VALUES($1,'event',$2,'spam','{\"body\":\"Expired event content\"}')",[actor,old]);
 await db.query("UPDATE public.community_events SET ends_at=now()-interval '1 second' WHERE id=$1",[old]);
 assert.equal((await db.query('SELECT public.community_can_read_event($1) AS allowed',[old])).rows[0].allowed,false);
 const require=createRequire(import.meta.url),swc=require('next/dist/build/swc');await swc.loadBindings();
 const module={exports:{}};vm.runInNewContext(swc.transformSync(fs.readFileSync('lib/event-cleanup-worker.ts','utf8'),{filename:'worker.ts',jsc:{parser:{syntax:'typescript'},target:'es2022'},module:{type:'commonjs'}}).code,{module,exports:module.exports});
 const {runEventCleanup}=module.exports,query=(sql,args)=>db.query(sql,args);
 const failed=await runEventCleanup(query,async()=>{throw Error('Simulated storage interruption');});assert.equal(failed.eventsDeleted,1);assert.equal(failed.imagesPending,1);
 for(const table of ['community_events','community_event_saves','community_event_images','community_event_reactions','community_event_revisions']){
  const column=table==='community_events'?'id':'event_id';assert.equal((await db.query(`SELECT 1 FROM public.${table} WHERE ${column}=$1`,[old])).rowCount,0);
 }
 assert.equal((await db.query('SELECT 1 FROM public.community_events WHERE id=$1',[future])).rowCount,1);
 assert.equal((await db.query('SELECT 1 FROM public.community_poster_assets WHERE id=$1',[shared])).rowCount,1);
 assert.equal((await db.query('SELECT evidence FROM public.community_reports WHERE target_id=$1',[old])).rows[0].evidence,null);
 await db.query("UPDATE public.community_event_media_deletions SET next_attempt_at=now()-interval '1 second'");
 const deleted=[];const success=await runEventCleanup(query,async key=>{deleted.push(key);});assert.equal(success.eventsDeleted,0);assert.equal(success.imagesDeleted,1);assert.equal(deleted[0],`expiry/${exclusive}.webp`);
 assert.equal((await runEventCleanup(query,async()=>{})).imagesDeleted,0);
 await db.query('SAVEPOINT unauthorized');await db.query('SET LOCAL ROLE authenticated');
 await assert.rejects(()=>db.query('SELECT public.community_purge_expired_events(200)'),error=>error.code==='42501');await db.query('ROLLBACK TO SAVEPOINT unauthorized');
 console.log('PASS SQL expiry: immediate access denial, hard deletion and dependent cascades, future/shared-media preservation, evidence removal, durable image retry, duplicate-run safety and service-only cleanup. Everything rolled back.');
}finally{await db.query('ROLLBACK');db.release();await pool.end();}
