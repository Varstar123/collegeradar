import type {LocalAdminState} from './local-admin-types';

export function eventHasEnded(event:{ends_at:string},now=Date.now()){
 const end=Date.parse(event.ends_at);
 return Number.isFinite(end)&&end<=now;
}

export function expireLocalEvents(state:LocalAdminState,now=Date.now()){
 const expired=state.events.filter(event=>eventHasEnded(event,now));
 const ids=new Set(expired.map(event=>event.id));
 if(!ids.size)return 0;
 const imageIds=(event:LocalAdminState['events'][number])=>[...(event.images??[]).map(image=>image.id),...(event.poster_id?[event.poster_id]:[])];
 const candidates=new Set(expired.flatMap(imageIds));
 state.events=state.events.filter(event=>!ids.has(event.id));
 const shared=new Set(state.events.flatMap(imageIds));
 state.poster_deletions??=[];
 state.poster_assets=state.poster_assets.filter(asset=>{
  if(!candidates.has(asset.id)||shared.has(asset.id))return true;
  if(!state.poster_deletions.some(job=>job.id===asset.id))state.poster_deletions.push({id:asset.id,object_key:asset.object_key});
  return false;
 });
 for(const id of ids){delete state.event_saves[id];delete state.reactions[`event:${id}`];delete state.moderation_versions[`event:${id}`];}
 for(const report of state.reports){if(report.target_kind==='event'&&ids.has(report.target_id)){report.evidence=null;report.evidence_expires_at=new Date(now).toISOString();}}
 return ids.size;
}
