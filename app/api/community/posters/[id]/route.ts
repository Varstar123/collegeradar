import {getAccount} from '@/lib/auth/server';
import {localTestingAllowed} from '@/lib/auth/testing';
import {communityCan,communityRestricted} from '@/lib/community-permissions';
import {canReadCommunityEvent} from '@/lib/community-event-access';
import {readLocalAdminState} from '@/lib/local-admin-store';
import {accountQuery} from '@/lib/neon/database';
import {readPoster} from '@/lib/community-poster-storage';
export const runtime='nodejs';
export async function GET(_:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;if(!/^[a-f0-9-]{36}$/i.test(id))return new Response('Poster unavailable',{status:404});
 const account=await getAccount(),local=await localTestingAllowed();let key:string|undefined;
 if(local){
  const state=await readLocalAdminState(),asset=state.poster_assets.find(row=>row.id===id&&row.ready);
  const owner=asset&&account?.id===asset.author_id&&account?.role==='student'&&account.college_id&&account.email_verified&&!communityRestricted(account,'suspend');
  const admin=communityCan(account,'moderate','events');
  const visible=state.events.some(event=>(event.poster_id===id||event.images?.some(image=>image.id===id))&&canReadCommunityEvent(account,event));
  if(asset&&(owner||admin||visible))key=asset.object_key;
 }
 else{try{const {rows}=await accountQuery('SELECT * FROM public.community_poster_access($1)',[id],account?.id??null);key=rows[0]?.object_key;}catch{}}
 if(!key)return new Response('Poster unavailable',{status:404,headers:{'Cache-Control':'private, no-store'}});
 try{const bytes=await readPoster(id,key,local);return new Response(new Uint8Array(bytes),{headers:{'Content-Type':'image/webp','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox"}});}catch{return new Response('Poster unavailable',{status:404,headers:{'Cache-Control':'private, no-store'}});}
}
