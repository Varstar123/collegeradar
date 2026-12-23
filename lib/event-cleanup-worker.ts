type Query=(text:string,values?:unknown[])=>Promise<{rows:Record<string,unknown>[]}>

export async function runEventCleanup(query:Query,removeObject:(key:string)=>Promise<unknown>){
 const purge=await query('SELECT public.community_purge_expired_events($1) AS removed',[200]);
 const jobs=await query(`UPDATE public.community_event_media_deletions SET lease_token=gen_random_uuid(),leased_until=now()+interval '5 minutes'
 WHERE asset_id IN (SELECT asset_id FROM public.community_event_media_deletions WHERE next_attempt_at<=now() AND (leased_until IS NULL OR leased_until<=now()) ORDER BY created_at LIMIT 50 FOR UPDATE SKIP LOCKED)
 RETURNING asset_id,object_key,lease_token`);
 let imagesDeleted=0,imagesPending=0;
 for(const job of jobs.rows){
  try{
   await removeObject(String(job.object_key));
   await query('DELETE FROM public.community_event_media_deletions WHERE asset_id=$1 AND lease_token=$2',[job.asset_id,job.lease_token]);
   imagesDeleted++;
  }catch{
   await query(`UPDATE public.community_event_media_deletions SET attempts=attempts+1,lease_token=NULL,leased_until=NULL,
    next_attempt_at=now()+least(3600,60*power(2,least(attempts,6))) * interval '1 second' WHERE asset_id=$1 AND lease_token=$2`,[job.asset_id,job.lease_token]);
   imagesPending++;
  }
 }
 return {eventsDeleted:Number(purge.rows[0]?.removed??0),imagesDeleted,imagesPending};
}
