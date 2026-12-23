import type {Account} from './auth/roles';
export type CommunityModule='normal'|'college'|'member'|'student'|'faculty'|'admin';
export type CommunitySpace='global'|'intercollege'|'suggestions'|'events';
export type CommunityAction='read'|'post'|'reply'|'react'|'vote'|'submit-event'|'publish-site'|'moderate';
export function communityPersona(account:Account|null):'member'|'student'|'faculty'|'admin'{
 if(account?.role==='admin')return 'admin';
 return account?.college_id&&(account.role==='student'||account.role==='faculty')?account.role:'member';
}
export function communityRestricted(account:Account|null,kind:'mute'|'suspend',now=Date.now()){
 const until=kind==='mute'?account?.community_muted_until:account?.community_suspended_until;
 return Boolean(until&&Date.parse(until)>now);
}
export function communityCan(account:Account|null,action:CommunityAction,space:CommunitySpace,now=Date.now()){
 if(!['global','intercollege','suggestions','events'].includes(space))return false;
 const persona=communityPersona(account),suspended=communityRestricted(account,'suspend',now);
 const readable=space!=='intercollege'||(!suspended&&persona!=='member'&&Boolean(account?.email_verified));
 if(action==='read')return readable;
 if(!readable||!account?.email_verified||suspended||communityRestricted(account,'mute',now))return false;
 if(action==='react'||action==='vote')return true;
 if(action==='publish-site'||action==='moderate')return persona==='admin';
 if(action==='submit-event')return persona==='student';
 if(action==='post'||action==='reply')return persona==='admin'||space==='global'||space==='suggestions'||persona==='student'||persona==='faculty';
 return false;
}
// Compatibility for preview callers while all request paths move to actor checks.
export function communityPermissions(module:CommunityModule,space:CommunitySpace){
 const college=module==='college'||module==='student'||module==='faculty';
 return {canRead:['global','intercollege','suggestions','events'].includes(space)&&(space!=='intercollege'||college||module==='admin'),canPost:['global','intercollege','suggestions','events'].includes(space)&&(module==='admin'||space==='global'||space==='suggestions'||college)};
}
