import {Pool} from 'pg';
import {attachDatabasePool} from '@neon/functions';
import {parseTriggerDelivery} from '@neon/functions/triggers';
import {Files} from 'files-sdk';
import {neon} from 'files-sdk/neon';
import {runEventCleanup} from './lib/event-cleanup-worker';

const pool=new Pool({connectionString:process.env.DATABASE_URL?.replace('sslmode=require','sslmode=verify-full'),max:3,connectionTimeoutMillis:10000,idleTimeoutMillis:10000});
attachDatabasePool(pool);
pool.on('error',()=>console.error('Event cleanup database connection interrupted'));
let storage:Files|undefined;

export default {
 async fetch(request:Request):Promise<Response>{
  if(request.method!=='POST')return new Response('Method not allowed',{status:405});
  // Neon's proxy strips caller-supplied x-neon-* headers. Only authentic trigger
  // deliveries reach this parser with matching invocation IDs.
  const delivery=await parseTriggerDelivery(request);
  if(!delivery.ok)return new Response('Unauthorized',{status:401});
  if(delivery.invocation.type!=='schedule'||delivery.invocation.trigger.name!=='community-event-expiry')return new Response('Forbidden',{status:403});
  try{
   const result=await runEventCleanup((text,values)=>pool.query(text,values),key=>{
    storage??=new Files({adapter:neon({bucket:'community-posters'})});
    return storage.delete(key);
   });
   return Response.json(result,{status:result.imagesPending?503:200,headers:{'Cache-Control':'no-store'}});
  }catch{
   console.error('Event cleanup could not complete; the next scheduled run will retry.');
   return Response.json({error:'Event cleanup will retry.'},{status:503});
  }
 },
};
