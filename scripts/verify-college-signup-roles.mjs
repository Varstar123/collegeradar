import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {Pool} from 'pg';

const branch=process.argv[process.argv.indexOf('--branch')+1];
if(!process.argv.includes('--branch') || branch==='production')throw Error('A temporary test branch is required');
const output=execFileSync(process.execPath,[`${process.env.APPDATA}/npm/node_modules/neon/dist/index.js`,'connection-string',branch,'--project-id','solitary-rain-78079814','--no-analytics'],{encoding:'utf8',stdio:['ignore','pipe','pipe']});
const url=output.match(/postgres(?:ql)?:\/\/[^\s]+/)?.[0];
assert.ok(url,'Test branch connection available');
const pool=new Pool({connectionString:url.replace('sslmode=require','sslmode=verify-full'),max:1});
const db=await pool.connect();
try{
 await db.query('BEGIN');
 await db.query("INSERT INTO public.student_email_domains(domain,college_id) VALUES('students.verified-fixture.test','geck') ON CONFLICT(domain) DO NOTHING");
 for(const [kind,domain,verified,expected] of [
  ['student','students.verified-fixture.test',true,'student'],['faculty','students.verified-fixture.test',true,'member'],
  ['student','geckkd.ac.in',true,'member'],['faculty','geckkd.ac.in',true,'member'],
  ['student','geckkd.ac.in',false,'member'],['faculty','example.com',true,'member'],
  ['student','geckkd.ac.in.example.com',true,'member'],['parent','geckkd.ac.in',true,'member'],
 ]){
  const id=randomUUID();
  await db.query(`INSERT INTO auth.users(id,external_id,email,email_confirmed_at,raw_user_meta_data) VALUES($1,$2,$3,CASE WHEN $4 THEN now() END,$5)`,[id,`role-test-${id}`,`role-test-${id}@${domain}`,verified,JSON.stringify({display_name:'Role test',account_kind:kind,requested_college:'A different college'})]);
  await db.query("SELECT set_config('cr.account_id',$1,true)",[id]);
  await db.query('SET LOCAL ROLE authenticated');
  await db.query('SELECT public.verify_student_membership()');
  const {rows:[profile]}=await db.query('SELECT role,college_id,student_verified_until FROM public.profiles WHERE id=$1',[id]);
  assert.equal(profile.role,expected);
  assert.equal(profile.college_id,expected==='member'?null:'geck');
  assert.equal(profile.student_verified_until,null,'Signup roles do not fabricate reviewed enrollment');
  await db.query('SAVEPOINT message_attempt');
  let posted=false;
  try{
   const result=await db.query("INSERT INTO public.community_messages(body,space) VALUES('Temporary permissions test','intercollege') RETURNING author_role,author_college_name");
   posted=true;assert.equal(result.rows[0].author_role,expected);
   assert.ok(result.rows[0].author_college_name);
  }catch(error){if(expected!=='member')throw error;await db.query('ROLLBACK TO SAVEPOINT message_attempt');}
  assert.equal(posted,expected!=='member');
  await db.query('RESET ROLE');
  console.log(`PASS ${kind}, ${domain}, verified=${verified}: role=${expected}; intercollege post=${posted}`);
 }
 console.log('PASS college derived from email; unverified, unknown and lookalike domains denied. All test changes rolled back.');
}finally{await db.query('ROLLBACK');db.release();await pool.end();}
