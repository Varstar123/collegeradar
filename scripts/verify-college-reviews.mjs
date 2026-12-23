import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import nextEnv from '@next/env';
import {Pool} from 'pg';
nextEnv.loadEnvConfig(process.cwd());
const branch=process.argv[2];if(!(branch?.startsWith('verify-college-')||branch?.startsWith('verify-community-release-')))throw new Error('Use an isolated verify-college-* branch.');
const output=execFileSync(process.execPath,[`${process.env.APPDATA}/npm/node_modules/neon/dist/index.js`,'connection-string',branch,'--no-analytics'],{encoding:'utf8',stdio:['ignore','pipe','pipe']});
const url=output.match(/postgres(?:ql)?:\/\/[^\s]+/)[0];
const pool=new Pool({connectionString:url.replace('sslmode=require','sslmode=verify-full'),max:1}),db=await pool.connect();
async function scoped(id,sql,values=[]){await db.query("SELECT set_config('cr.account_id',$1,true)",[id??'']);await db.query(`SET LOCAL ROLE ${id?'authenticated':'anon'}`);try{return await db.query(sql,values);}finally{await db.query('RESET ROLE');}}
async function denied(id,sql,values=[]){await db.query('SAVEPOINT negative');let rejected=false;try{await scoped(id,sql,values);}catch{rejected=true;await db.query('ROLLBACK TO SAVEPOINT negative');}await db.query('RELEASE SAVEPOINT negative');assert(rejected,'Unauthorized query must fail');}
try{
 await db.query('BEGIN');
 const ids=Object.fromEntries(['student','alumni','guest','faculty','foreign','unverified'].map(kind=>[kind,randomUUID()]));
 for(const [kind,id]of Object.entries(ids)){
  const email=`review-${id}@${kind==='alumni'?'geckkd.ac.in':'example.com'}`;
  await db.query('INSERT INTO auth.users(id,external_id,email,email_confirmed_at,raw_user_meta_data) VALUES($1,$2,$3,$4,$5)',[id,`review-test-${id}`,email,kind==='unverified'?null:new Date(),JSON.stringify({display_name:`Review ${kind}`,account_kind:kind==='foreign'||kind==='unverified'?'student':kind==='guest'?'plus_two':kind})]);
  if(['student','foreign','unverified'].includes(kind))await db.query("UPDATE public.profiles SET role='student',college_id=$2 WHERE id=$1",[id,kind==='foreign'?'cet':'geck']);
  if(kind==='faculty')await db.query("UPDATE public.profiles SET role='faculty',college_id='geck' WHERE id=$1",[id]);
 }
 const insert='INSERT INTO public.college_written_reviews(college_id,title,body) VALUES($1,$2,$3) RETURNING id';
 const text='This is temporary database test feedback about practical projects and learning spaces, rolled back after verification.';
 const student=(await scoped(ids.student,insert,['geck','Student experience',text])).rows[0].id;
 const alumni=(await scoped(ids.alumni,insert,['geck','Alumni experience',text])).rows[0].id;
 for(const kind of ['guest','faculty','foreign','unverified'])await denied(ids[kind],insert,['geck','Unauthorized review',text]);
 await denied(null,'SELECT * FROM public.college_written_reviews');
 await denied(ids.guest,'SELECT public.college_reviewer_kind($1,$2)',[ids.student,'geck']);
 const publicRows=(await scoped(null,'SELECT * FROM public.college_written_review_feed($1,$2)',['geck',0])).rows;
 for(const [id,kind]of [[student,'student'],[alumni,'alumni']]){const row=publicRows.find(row=>row.id===id);assert(row);assert.equal(row.author_kind,kind);assert(!row.mine);assert(!Object.hasOwn(row,'author_id'));}
 const mine=(await scoped(ids.student,'SELECT * FROM public.college_written_review_feed($1,$2)',['geck',0])).rows;assert(mine.find(row=>row.id===student).mine);assert(!mine.find(row=>row.id===alumni).mine);
 assert.equal((await scoped(ids.guest,'UPDATE public.college_written_reviews SET title=$1 WHERE id=$2',['Stolen review',student])).rowCount,0);
 assert.equal((await scoped(ids.alumni,'DELETE FROM public.college_written_reviews WHERE id=$1',[student])).rowCount,0);
 await scoped(ids.student,'INSERT INTO public.college_written_reviews(college_id,title,body) VALUES($1,$2,$3) ON CONFLICT(author_id,college_id) DO UPDATE SET title=excluded.title,body=excluded.body',['geck','Updated student experience',text]);
 assert.equal((await scoped(ids.student,'SELECT title FROM public.college_written_reviews WHERE id=$1',[student])).rows[0].title,'Updated student experience');
 await denied(ids.student,insert,['geck','Tiny','Too short']);
 await db.query('UPDATE auth.users SET email_confirmed_at=NULL WHERE id=$1',[ids.alumni]);
 assert(!(await scoped(null,'SELECT * FROM public.college_written_review_feed($1,$2)',['geck',0])).rows.some(row=>row.id===alumni));
 assert.equal((await scoped(ids.alumni,'DELETE FROM public.college_written_reviews WHERE id=$1',[alumni])).rowCount,1);
 console.log('PASS Neon written reviews: student/alumni publication; own upsert/delete; guest/faculty/foreign-college/unverified rejection; public safe feed; author identity privacy; other-author edit/delete denied; lost-verification hiding; length constraints. All fixtures rolled back.');
}finally{await db.query('ROLLBACK');db.release();await pool.end();}
