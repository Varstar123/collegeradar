import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {Pool} from 'pg';

const branch=process.argv[2];assert(branch?.startsWith('verify-community-'),'Use an isolated verify-community-* branch');
const output=execFileSync(process.execPath,[`${process.env.APPDATA}/npm/node_modules/neon/dist/index.js`,'connection-string',branch,'--no-analytics'],{encoding:'utf8',stdio:['ignore','pipe','pipe']});
const pool=new Pool({connectionString:output.match(/postgres(?:ql)?:\/\/[^\s]+/)[0].replace('sslmode=require','sslmode=verify-full'),max:1}),db=await pool.connect();
async function scoped(id,sql,args=[]){await db.query("SELECT set_config('cr.account_id',$1,true)",[id??'']);await db.query(`SET LOCAL ROLE ${id?'authenticated':'anon'}`);try{return await db.query(sql,args);}finally{await db.query('RESET ROLE');}}
async function denied(id,sql,args=[]){await db.query('SAVEPOINT denied');let failed=false;try{await scoped(id,sql,args);}catch{failed=true;await db.query('ROLLBACK TO SAVEPOINT denied');}await db.query('RELEASE SAVEPOINT denied');assert(failed,'Unauthorized request must be rejected');}
try{
 await db.query('BEGIN');const actors={};
 for(const kind of ['student','student2','member','faculty','admin']){
  const id=randomUUID();await db.query("INSERT INTO auth.users(id,external_id,email,email_confirmed_at,raw_user_meta_data) VALUES($1,$2,$3,now(),'{}')",[id,`event-card-${id}`,`${id}@example.com`]);
  await db.query('UPDATE public.profiles SET role=$2,college_id=$3 WHERE id=$1',[id,kind==='student2'?'student':kind,kind==='student2'?'cet':['student','faculty'].includes(kind)?'geck':null]);actors[kind]=id;
 }
 const student=actors.student,images=[];
 for(let i=0;i<3;i++){
  const id=randomUUID();await scoped(student,'SELECT public.community_reserve_poster($1,$2,600,400,1000)',[id,`Test image number ${i+1}`]);await scoped(student,'SELECT public.community_ready_poster($1)',[id]);images.push(id);
 }
 const input={title:'Temporary event card',description:'Temporary event for audience and image permission verification.',organizer:'Test club',venue:'Test venue',starts_at:new Date(Date.now()+86400000).toISOString(),ends_at:new Date(Date.now()+90000000).toISOString(),registration_url:'https://example.com/register',registration_deadline:null,price:'',audience:'students',image_ids:images};
 for(const actor of [actors.member,actors.faculty,actors.admin,null])await denied(actor,'SELECT public.community_save_event($1)',[JSON.stringify(input)]);
 for(const actor of [actors.member,actors.faculty,actors.admin])await denied(actor,'SELECT public.community_reserve_poster($1,$2,600,400,1000)',[randomUUID(),'Forbidden student image']);
 const event=(await scoped(student,'SELECT public.community_save_event($1) AS id',[JSON.stringify(input)])).rows[0].id;input.id=event;
 for(const actor of [student,actors.student2,actors.admin]){
  const row=(await scoped(actor,'SELECT * FROM public.community_event_feed()')).rows.find(row=>row.id===event);assert(row);assert.equal(row.images.length,3);assert(row.college_name);assert.equal(row.registration_url,input.registration_url);
 }
 for(const actor of [actors.member,actors.faculty,null]){
  assert(!(await scoped(actor,'SELECT * FROM public.community_event_feed()')).rows.some(row=>row.id===event));
  assert.equal((await scoped(actor,'SELECT * FROM public.community_events WHERE id=$1',[event])).rowCount,0);
  for(const image of images)assert.equal((await scoped(actor,'SELECT * FROM public.community_poster_access($1)',[image])).rowCount,0);
 }
 await denied(actors.student2,'SELECT public.community_save_event($1)',[JSON.stringify(input)]);
 await denied(student,'SELECT public.community_save_event($1)',[JSON.stringify({...input,image_ids:[...images,randomUUID()]})]);
 await denied(student,'SELECT public.community_save_event($1)',[JSON.stringify({...input,image_ids:[images[0],images[0]]})]);
 await denied(student,'SELECT public.community_save_event($1)',[JSON.stringify({...input,registration_url:'javascript:alert(1)'})]);
 await denied(student,'SELECT public.community_save_event($1)',[JSON.stringify({...input,registration_url:'https://user:password@example.com'})]);
 await denied(actors.student2,'SELECT public.community_save_event($1)',[JSON.stringify({...input,id:undefined})]);
 await denied(actors.member,"SELECT public.community_react_event($1,'heart',true)",[event]);
 await scoped(actors.student2,"SELECT public.community_react_event($1,'heart',true)",[event]);await scoped(actors.student2,"SELECT public.community_react_event($1,'heart',true)",[event]);
 let row=(await scoped(actors.student2,'SELECT * FROM public.community_event_feed()')).rows.find(row=>row.id===event);assert.equal(row.reactions[0].count,1);assert.equal(row.reactions[0].mine,true);
 await scoped(actors.student2,"SELECT public.community_react_event($1,'heart',false)",[event]);row=(await scoped(student,'SELECT * FROM public.community_event_feed()')).rows.find(row=>row.id===event);assert.equal(row.reactions.length,0);
 input.audience='public';await scoped(student,'SELECT public.community_save_event($1)',[JSON.stringify(input)]);
 assert((await scoped(null,'SELECT * FROM public.community_event_feed()')).rows.some(row=>row.id===event));
 assert.equal((await scoped(null,'SELECT * FROM public.community_poster_access($1)',[images[2]])).rowCount,1);
 input.audience='students';await scoped(student,'SELECT public.community_save_event($1)',[JSON.stringify(input)]);
 assert.equal((await scoped(null,'SELECT * FROM public.community_poster_access($1)',[images[2]])).rowCount,0);
 await db.query("UPDATE public.profiles SET role='member' WHERE id=$1",[student]);
 assert(!(await scoped(student,'SELECT * FROM public.community_event_feed()')).rows.some(row=>row.id===event));
 assert.equal((await scoped(student,'SELECT * FROM public.community_poster_access($1)',[images[2]])).rowCount,0);
 await db.query("UPDATE public.profiles SET community_suspended_until=now()+interval '1 hour' WHERE id=$1",[actors.student2]);
 assert(!(await scoped(actors.student2,'SELECT * FROM public.community_event_feed()')).rows.some(row=>row.id===event));
 console.log('PASS event SQL: student-only creation/uploads, 3-image cap, ownership, role/audience isolation, image access, registration validation, reaction counts/idempotence, public access and audience revocation. Fixtures rolled back.');
}finally{await db.query('ROLLBACK');db.release();await pool.end();}
