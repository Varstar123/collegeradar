import 'server-only';
import {readLocalAdminState,mutateLocalAdminState} from './local-admin-store';
import {removePoster} from './community-poster-storage';
import {eventHasEnded,expireLocalEvents} from './event-expiry';

export async function readCurrentEventState(){
 const state=await readLocalAdminState();
 if(!state.events.some(event=>eventHasEnded(event))&&!state.poster_deletions.length)return state;
 const jobs=await mutateLocalAdminState(current=>{expireLocalEvents(current);return [...current.poster_deletions];});
 for(const job of jobs){
  try{
   await removePoster(job.id,job.object_key,true);
   await mutateLocalAdminState(current=>{current.poster_deletions=current.poster_deletions.filter(item=>item.id!==job.id);});
  }catch{ /* Keep the durable queue entry; the next local event read retries. */ }
 }
 return readLocalAdminState();
}
