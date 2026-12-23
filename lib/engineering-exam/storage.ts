import 'server-only';
import {createHash,randomUUID} from 'node:crypto';
import {readFile,writeFile,mkdir,rename} from 'node:fs/promises';
import path from 'node:path';
import {pool} from '@/lib/neon/database';
import {localTestingAllowed} from '@/lib/auth/testing';
import type {Attempt} from './types';

type Work<T>=(attempt:Attempt|null,now:number)=>{attempt:Attempt|null;value:T};
const queues=globalThis as typeof globalThis&{examQueue?:Promise<unknown>};
export async function withAttempt<T>(token:string,work:Work<T>):Promise<T>{
 const owner=createHash('sha256').update(token).digest('hex');
 if(await localTestingAllowed()){
  const filename=path.basename(process.env.COLLEGERADAR_LOCAL_STORE||'admin-state.json');
  const location=path.join(process.cwd(),'.local',`exam-${filename}`);
  const operation=(queues.examQueue??Promise.resolve()).catch(()=>{}).then(async()=>{
   await mkdir(path.dirname(location),{recursive:true});
   let rows:Record<string,{attempt:Attempt;updated:number}>={};
   try{rows=JSON.parse(await readFile(location,'utf8'));}catch(error){if((error as NodeJS.ErrnoException).code!=='ENOENT')throw error;}
   const now=Date.now();for(const [key,row]of Object.entries(rows))if(row.updated<now-7*86400000)delete rows[key];
   const result=work(rows[owner]?.attempt??null,now);
   if(result.attempt)rows[owner]={attempt:result.attempt,updated:now};
   const temp=`${location}.${randomUUID()}.tmp`;await writeFile(temp,JSON.stringify(rows));await rename(temp,location);return result.value;
  });queues.examQueue=operation;return operation;
 }
 if(!process.env.DATABASE_URL)throw new Error('Exam database is not configured.');
 const connection=await pool.connect();
 try{
  await connection.query('BEGIN');
  await connection.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 7228))',[owner]);
  const {rows}=await connection.query('SELECT payload FROM public.engineering_exam_attempts WHERE owner_hash=$1 AND updated_at > now() - interval \'7 days\' FOR UPDATE',[owner]);
  const clock=await connection.query('SELECT extract(epoch FROM clock_timestamp())*1000 AS ms');
  const now=Number(clock.rows[0].ms);const result=work(rows[0]?.payload??null,now);
  if(result.attempt)await connection.query('INSERT INTO public.engineering_exam_attempts(owner_hash,payload,updated_at) VALUES($1,$2,now()) ON CONFLICT(owner_hash) DO UPDATE SET payload=excluded.payload,updated_at=excluded.updated_at',[owner,JSON.stringify(result.attempt)]);
  await connection.query('COMMIT');return result.value;
 }catch(error){await connection.query('ROLLBACK');throw error;}finally{connection.release();}
}
