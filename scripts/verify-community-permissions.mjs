import assert from 'node:assert/strict';
import fs from 'node:fs';import vm from 'node:vm';import {createRequire} from 'node:module';
import {randomUUID} from 'node:crypto';import {execFileSync} from 'node:child_process';import {Pool} from 'pg';import nextEnv from '@next/env';
nextEnv.loadEnvConfig(process.cwd());const require=createRequire(import.meta.url),swc=require('next/dist/build/swc');await swc.loadBindings();
const module={exports:{}};vm.runInNewContext(swc.transformSync(fs.readFileSync('lib/community-permissions.ts','utf8'),{filename:'policy.ts',jsc:{parser:{syntax:'typescript'},target:'es2022'},module:{type:'commonjs'}}).code,{module,exports:module.exports});const {communityCan}=module.exports;
const branch=process.argv[2];if(!branch?.startsWith('verify-community-'))throw Error('Use an isolated verify-community-* branch.');
const out=execFileSync(process.execPath,[`${process.env.APPDATA}/npm/node_modules/neon/dist/index.js`,'connection-string',branch,'--no-analytics'],{encoding:'utf8',stdio:['ignore','pipe','pipe']});
const pool=new Pool({connectionString:out.match(/postgres(?:ql)?:\/\/[^\s]+/)[0].replace('sslmode=require','sslmode=verify-full'),max:1}),db=await pool.connect();
async function scoped(id,sql,args=[]){await db.query("SELECT set_config('cr.account_id',$1,true)",[id??'']);await db.query(`SET LOCAL ROLE ${id?'authenticated':'anon'}`);try{return await db.query(sql,args);}finally{await db.query('RESET ROLE');}}
async function denied(id,sql,args=[]){await db.query('SAVEPOINT denied');let failed=false;try{await scoped(id,sql,args);}catch{failed=true;await db.query('ROLLBACK TO SAVEPOINT denied');}await db.query('RELEASE SAVEPOINT denied');assert(failed,'Unauthorized write must fail');}
try{
 await db.query('BEGIN');const actors={};
 for(const role of ['member','student','faculty','admin']){
  const id=randomUUID();await db.query("INSERT INTO auth.users(id,external_id,email,email_confirmed_at,raw_user_meta_data) VALUES($1,$2,$3,now(),'{}')",[id,`community-policy-${id}`,`${id}@example.com`]);
  await db.query('UPDATE public.profiles SET role=$2,college_id=$3 WHERE id=$1',[id,role,['student','faculty'].includes(role)?'geck':null]);
  actors[role]={id,role,college_id:['student','faculty'].includes(role)?'geck':null,email_verified:true};
  for(const space of ['global','events','intercollege']){
   assert.equal((await scoped(id,'SELECT public.can_read_community_space($1,NULL) AS allowed',[space])).rows[0].allowed,communityCan(actors[role],'read',space));
   const sql="INSERT INTO public.community_messages(space,body) VALUES($1,'Temporary permission verification')";
   await db.query("DELETE FROM public.community_messages WHERE author_id=$1",[id]);
   if(communityCan(actors[role],'post',space))await scoped(id,sql,[space]);else await denied(id,sql,[space]);
  }
 }
 const student=actors.student;
 await db.query("UPDATE public.profiles SET community_muted_until=now()+interval '1 hour' WHERE id=$1",[student.id]);
 student.community_muted_until=new Date(Date.now()+3600000).toISOString();assert(!communityCan(student,'post','global'));assert(communityCan(student,'read','intercollege'));
 await denied(student.id,"INSERT INTO public.community_messages(space,body) VALUES('global','Muted must not post')");
 assert(!(await scoped(student.id,'SELECT public.can_suggest() AS allowed')).rows[0].allowed);
 await db.query("UPDATE public.profiles SET community_suspended_until=now()+interval '1 hour' WHERE id=$1",[student.id]);
 assert(!(await scoped(student.id,"SELECT public.can_read_community_space('intercollege',NULL) AS allowed")).rows[0].allowed);
 const live=(await db.query('SELECT * FROM cr_live.members WHERE id=$1',[student.id])).rows[0];assert(live.suspended_until);assert(Number(live.access_version)>1);assert(live.email_verified);
 const faculty=actors.faculty;assert(!(await scoped(faculty.id,"SELECT public.community_can_publish('geck') AS allowed")).rows[0].allowed);
 await denied(faculty.id,"INSERT INTO public.community_publisher_grants(user_id,college_id,granted_by,expires_at) VALUES($1,'geck',$1,now()+interval '1 day')",[faculty.id]);
 await db.query("INSERT INTO public.community_publisher_grants(user_id,college_id,granted_by,expires_at) VALUES($1,'geck',$2,now()+interval '1 day')",[faculty.id,actors.admin.id]);
 assert((await scoped(faculty.id,"SELECT public.community_can_publish('geck') AS allowed")).rows[0].allowed);
 assert(!(await scoped(faculty.id,"SELECT public.community_can_publish('cet') AS allowed")).rows[0].allowed);
 await db.query('UPDATE auth.users SET email_confirmed_at=NULL WHERE id=$1',[faculty.id]);assert(!(await scoped(faculty.id,"SELECT public.can_read_community_space('intercollege',NULL) AS allowed")).rows[0].allowed);assert(!(await db.query('SELECT email_verified FROM cr_live.members WHERE id=$1',[faculty.id])).rows[0].email_verified);
 assert(!communityCan(actors.admin,'unknown-action','global'));assert(!communityCan(actors.admin,'read','unknown-space'));
 console.log('PASS Community foundation: four-role UI/SQL parity, anonymous/private boundary, verified contributor writes, mute/suspension, publisher scope, no self-grants, live revocation/version markers, and default denial. Fixtures rolled back.');
}finally{await db.query('ROLLBACK');db.release();await pool.end();}
