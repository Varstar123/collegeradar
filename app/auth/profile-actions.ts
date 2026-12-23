'use server';
import {requireAccount} from '@/lib/auth/server';
import {pool} from '@/lib/neon/database';
export async function saveProfilePhoto(photo:string|null):Promise<{error?:string}>{
 const account=await requireAccount();
 if(account.test_mode)return {error:'Photo uploads are available for real accounts.'};
 if(photo!==null){
  if(typeof photo!=='string'||photo.length>180000||!/^data:image\/webp;base64,[A-Za-z0-9+/]+={0,2}$/.test(photo))return {error:'Choose a smaller image and try again.'};
  const bytes=Buffer.from(photo.split(',')[1],'base64');
  if(bytes.toString('ascii',0,4)!=='RIFF'||bytes.toString('ascii',8,12)!=='WEBP')return {error:'That image could not be read. Try another photo.'};
 }
 await pool.query('UPDATE public.profiles SET profile_photo=$1 WHERE id=$2',[photo,account.id]);return {};
}
