import {NextRequest,NextResponse} from 'next/server';
import {getAccount} from '@/lib/auth/server';
import {communityCan} from '@/lib/community-permissions';
import {posterLimit,sanitizePoster} from '@/lib/community-poster-image';
import {writePoster,removePoster} from '@/lib/community-poster-storage';
import {mutateLocalAdminState} from '@/lib/local-admin-store';
import {accountQuery} from '@/lib/neon/database';
export const runtime='nodejs';export const maxDuration=30;
const reply=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
export async function POST(request:NextRequest){
 if(request.headers.get('origin')!==request.nextUrl.origin)return reply({error:'Refresh the page and retry.'},403);
 const account=await getAccount();if(!account||!communityCan(account,'submit-event','events'))return reply({error:'Only verified college students can upload event images.'},403);
 if(!['image/jpeg','image/png','image/webp'].includes(request.headers.get('content-type')??''))return reply({error:'Use a JPEG, PNG or WebP poster.'},400);
 let alt:string;try{alt=decodeURIComponent(request.headers.get('x-poster-alt')??'').trim();}catch{return reply({error:'Invalid poster description.'},400);}
 if(alt.length<5||alt.length>500)return reply({error:'Describe the poster in 5–500 characters.'},400);
 if(Number(request.headers.get('content-length')??0)>posterLimit||!request.body)return reply({error:'Use an image smaller than 2 MB.'},413);
 const chunks:Uint8Array[]=[];let size=0;const reader=request.body.getReader();
 try{for(;;){const chunk=await reader.read();if(chunk.done)break;size+=chunk.value.byteLength;if(size>posterLimit){await reader.cancel();return reply({error:'Use an image smaller than 2 MB.'},413);}chunks.push(chunk.value);}}catch{return reply({error:'The image upload was interrupted.'},400);}
 let image:Awaited<ReturnType<typeof sanitizePoster>>;
 try{image=await sanitizePoster(Buffer.concat(chunks));}catch{return reply({error:'The poster could not be decoded. Use a still JPEG, PNG or WebP image smaller than 2 MB.'},400);}
 const id=crypto.randomUUID();let key='';
 try{
  if(account.test_mode){key=`events/${account.id}/${id}.webp`;const result=await mutateLocalAdminState(state=>{if(state.poster_assets.filter(row=>row.author_id===account.id&&Date.parse(row.created_at)>Date.now()-3600000).length>=10)return false;state.poster_assets.push({id,author_id:account.id,object_key:key,alt,width:image.width,height:image.height,byte_size:image.bytes.length,ready:false,created_at:new Date().toISOString()});return true;});if(!result)return reply({error:'Please wait before uploading more posters.'},429);}
  else{const {rows}=await accountQuery('SELECT public.community_reserve_poster($1,$2,$3,$4,$5) AS key',[id,alt,image.width,image.height,image.bytes.length],account.id);key=rows[0].key;}
  await writePoster(id,key,image.bytes,Boolean(account.test_mode));
  if(account.test_mode)await mutateLocalAdminState(state=>{const asset=state.poster_assets.find(row=>row.id===id);if(asset)asset.ready=true;});
  else await accountQuery('SELECT public.community_ready_poster($1)',[id],account.id);
  return reply({id,url:`/api/community/posters/${id}`});
 }catch{
  if(key){try{await removePoster(id,key,Boolean(account.test_mode));}catch{}}
  return reply({error:'Poster storage is unavailable. Your event can be saved without a poster; please retry the image later.'},503);
 }
}
