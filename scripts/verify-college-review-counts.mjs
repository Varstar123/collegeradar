import assert from 'node:assert/strict';
import fs from 'node:fs';
import {randomUUID} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {Pool} from 'pg';
const branch=process.argv[2];assert(branch?.startsWith('verify-community-'),'Use an isolated verify-community-* branch.');
const output=execFileSync(process.execPath,[`${process.env.APPDATA}/npm/node_modules/neon/dist/index.js`,'connection-string',branch,'--no-analytics'],{encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:20000});
const pool=new Pool({connectionString:output.match(/postgres(?:ql)?:\/\/[^\s]+/)[0].replace('sslmode=require','sslmode=verify-full'),max:1,connectionTimeoutMillis:10000,statement_timeout:15000}),db=await pool.connect();
async function publicCounts(){await db.query('SET LOCAL ROLE anon');try{return (await db.query("SELECT * FROM public.college_written_review_counts('geck')")).rows[0];}finally{await db.query('RESET ROLE');}}
try{
 await db.query('BEGIN');
 await db.query(fs.readFileSync('neon/migrations/application/202610310006_college_review_counts.sql','utf8'));
 const baseline=await publicCounts(),ids=[];
 for(let i=0;i<25;i++){
  const id=randomUUID();ids.push(id);const alumni=i===24;
  await db.query('INSERT INTO auth.users(id,external_id,email,email_confirmed_at,raw_user_meta_data) VALUES($1,$2,$3,$4,$5)',[id,`review-count-${id}`,`${id}@${alumni?'geckkd.ac.in':'example.com'}`,i===23?null:new Date(),JSON.stringify({account_kind:alumni?'alumni':'student',display_name:'Temporary review count fixture'})]);
  await db.query("UPDATE public.profiles SET role=$2,account_kind=$3,college_id='geck' WHERE id=$1",[id,alumni?'member':'student',alumni?'alumni':'student']);
  // Insert while eligible, then revoke verification to test public visibility.
  if(i===23)await db.query('UPDATE auth.users SET email_confirmed_at=now() WHERE id=$1',[id]);
  await db.query("SELECT set_config('cr.account_id',$1,true)",[id]);
  await db.query("INSERT INTO public.college_written_reviews(author_id,college_id,title,body) VALUES($1,'geck','Temporary count fixture','A temporary review fixture used only to check public counts and pagination.')",[id]);
  if(i===23)await db.query('UPDATE auth.users SET email_confirmed_at=NULL WHERE id=$1',[id]);
  if(i===22)await db.query('UPDATE public.college_written_reviews SET moderation_hidden=true WHERE author_id=$1',[id]);
 }
 const counts=await publicCounts();assert.equal(Number(counts.total)-Number(baseline.total),23);assert.equal(Number(counts.students)-Number(baseline.students),22);assert.equal(Number(counts.alumni)-Number(baseline.alumni),1);
 assert.deepEqual(Object.keys(counts).sort(),['alumni','students','total']);
 await db.query('SET LOCAL ROLE anon');const feed=await db.query("SELECT * FROM public.college_written_review_feed('geck',0)");await db.query('RESET ROLE');assert.equal(feed.rows.length,21);assert(Number(counts.total)>feed.rows.length);
 await db.query('DELETE FROM public.college_written_reviews WHERE author_id=$1',[ids[0]]);
 assert.equal(Number((await publicCounts()).students),Number(counts.students)-1);
 console.log('PASS complete public review counts beyond pagination; separate students/alumni; moderation and verification exclusions; deletion updates; aggregate-only output. Everything rolled back.');
}finally{await db.query('ROLLBACK');db.release();await pool.end();}
