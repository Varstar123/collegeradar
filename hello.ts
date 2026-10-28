import { timingSafeEqual } from 'node:crypto';
import { Pool } from 'pg';
import {attachDatabasePool} from '@neon/functions';

const secret=process.env.ORIGIN_SECRET;
if(!secret)throw new Error('ORIGIN_SECRET is required');
const expected=Buffer.from(secret);
const pool=new Pool({connectionString:process.env.DATABASE_URL?.replace('sslmode=require','sslmode=verify-full'),max:3,idleTimeoutMillis:10000});
attachDatabasePool(pool);
pool.on('error',()=>console.error('Directory database connection interrupted'));

export default {
 async fetch(request: Request): Promise<Response> {
  const supplied=Buffer.from(request.headers.get('x-secret')??'');
  if(supplied.length!==expected.length || !timingSafeEqual(supplied,expected))return new Response('Unauthorized',{status:401});
  if(request.method!=='GET')return new Response('Method not allowed',{status:405});
  const {rows}=await pool.query('SELECT id,name,district,type,short,color,url,btech_course_count,autonomous,image_url FROM public.colleges WHERE published=true ORDER BY name');
  return Response.json({colleges:rows},{headers:{'Cache-Control':'private, no-store'}});
 },
};
