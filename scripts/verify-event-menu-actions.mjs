import {applyVerificationMigration} from './verification-migration.mjs';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {Pool} from 'pg';
const branch=process.argv[2];assert(branch?.startsWith('verify-community-'),'Use an isolated test branch');
const output=execFileSync(process.execPath,[`${process.env.APPDATA}/npm/node_modules/neon/dist/index.js`,'connection-string',branch,'--no-analytics'],{encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:20000});
const pool=new Pool({connectionString:output.match(/postgres(?:ql)?:\/\/[^\s]+/)[0].replace('sslmode=require','sslmode=verify-full'),max:1,connectionTimeoutMillis:10000,statement_timeout:15000}),db=await pool.connect();
async function scoped(id,sql,args=[]){await db.query("SELECT set_config('cr.account_id',$1,true)",[id??'']);await db.query(`SET LOCAL ROLE ${id?'authenticated':'anon'}`);let failed=false;try{return await db.query(sql,args);}catch(error){failed=true;throw error;}finally{if(!failed)await db.query('RESET ROLE');}}
async function denied(id,sql,args=[]){await db.query('SAVEPOINT denied');let failed=false;try{await scoped(id,sql,args);}catch{failed=true;await db.query('ROLLBACK TO SAVEPOINT denied');}await db.query('RELEASE SAVEPOINT denied');assert(failed,'Unauthorized action must fail');}
try{
 await db.query('BEGIN');
 if(!(await db.query("SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='community_events' AND column_name='show_time'")).rowCount)await db.query(await readFile('neon/migrations/application/202610310001_optional_event_time.sql','utf8'));
 await applyVerificationMigration(db,'202610310002_event_card_actions.sql');
 const actors={};
 for(const role of ['student','member','admin']){
  const id=randomUUID();await db.query("INSERT INTO auth.users(id,external_id,email,email_confirmed_at,raw_user_meta_data) VALUES($1,$2,$3,now(),'{}')",[id,`event-menu-${id}`,`${id}@example.com`]);await db.query('UPDATE public.profiles SET role=$2,college_id=$3 WHERE id=$1',[id,role,role==='student'?'geck':null]);actors[role]=id;
 }
 const input={title:'Temporary menu action event',description:'A temporary event to verify save, report, moderation and deletion.',organizer:'Test team',venue:'Test venue',starts_at:new Date(Date.now()+86400000).toISOString(),ends_at:new Date(Date.now()+90000000).toISOString(),registration_url:'https://example.com/register',audience:'public',image_ids:[],show_time:false};
 const event=(await scoped(actors.student,'SELECT public.community_save_event_card($1) AS id',[JSON.stringify(input)])).rows[0].id;input.id=event;
 await scoped(actors.member,'SELECT public.community_save_event_preference($1,true)',[event]);await scoped(actors.member,'SELECT public.community_save_event_preference($1,true)',[event]);
 assert.equal((await scoped(actors.member,'SELECT * FROM public.community_event_saves WHERE event_id=$1',[event])).rowCount,1);
 assert.equal((await scoped(actors.student,'SELECT * FROM public.community_event_saves WHERE event_id=$1',[event])).rowCount,0);
 assert.equal((await scoped(null,'SELECT * FROM public.community_event_saves WHERE event_id=$1',[event])).rowCount,0);
 await denied(null,'SELECT public.community_save_event_preference($1,true)',[event]);
 const report=(await scoped(actors.member,"SELECT public.community_report_event($1,'spam','Review this test event') AS id",[event])).rows[0].id;
 assert.equal((await scoped(actors.member,"SELECT public.community_report_event($1,'spam','Duplicate report') AS id",[event])).rows[0].id,report);
 const evidence=(await scoped(actors.admin,'SELECT public.community_moderation_inbox() AS data')).rows[0].data.reports.find(row=>row.id===report).evidence;assert.equal(evidence.body,input.description);assert.equal(evidence.title,input.title);
 await scoped(actors.admin,"SELECT public.community_decide_report($1,'hide','Hidden for this isolated test')",[report]);
 assert.equal((await scoped(actors.member,'SELECT * FROM public.community_events WHERE id=$1',[event])).rowCount,0);
 const decision=(await db.query('SELECT id FROM public.community_decisions WHERE report_id=$1',[report])).rows[0].id;
 await scoped(actors.student,"SELECT public.community_appeal($1,'Please review this isolated event test decision')",[decision]);
 const appeal=(await db.query('SELECT id FROM public.community_appeals WHERE decision_id=$1',[decision])).rows[0].id;
 await scoped(actors.admin,"SELECT public.community_resolve_appeal($1,true,'Restored after isolated appeal review')",[appeal]);
 assert.equal((await scoped(actors.member,'SELECT * FROM public.community_events WHERE id=$1',[event])).rowCount,1);
 await scoped(actors.member,'SELECT public.community_save_event_preference($1,false)',[event]);assert.equal((await scoped(actors.member,'SELECT * FROM public.community_event_saves WHERE event_id=$1',[event])).rowCount,0);
 input.audience='students';await scoped(actors.student,'SELECT public.community_save_event_card($1)',[JSON.stringify(input)]);
 await denied(actors.member,'SELECT public.community_save_event_preference($1,true)',[event]);await denied(actors.member,"SELECT public.community_report_event($1,'spam','Private event must not be accessible')",[event]);
 input.audience='public';await scoped(actors.student,'SELECT public.community_save_event_card($1)',[JSON.stringify(input)]);
 await scoped(actors.member,'SELECT public.community_save_event_preference($1,true)',[event]);
 for(const actor of [actors.member,actors.admin,null])await denied(actor,'SELECT public.community_delete_event($1)',[event]);
 await scoped(actors.student,'SELECT public.community_delete_event($1)',[event]);await scoped(actors.student,'SELECT public.community_delete_event($1)',[event]);
 assert.equal((await db.query('SELECT * FROM public.community_event_saves WHERE event_id=$1',[event])).rowCount,0);
 for(const actor of [actors.student,actors.member,actors.admin,null])assert.equal((await scoped(actor,'SELECT * FROM public.community_event_feed()')).rows.filter(row=>row.id===event).length,0);
 await denied(actors.student,'SELECT public.community_save_event_card($1)',[JSON.stringify(input)]);
 console.log('PASS event menu actions: private per-account saves, idempotence/unsave, report evidence and deduplication, moderation/appeals, audience enforcement, creator-only deletion, saved-list cleanup and deleted-event edit rejection. Schema and fixtures rolled back.');
}finally{await db.query('ROLLBACK');db.release();await pool.end();}
