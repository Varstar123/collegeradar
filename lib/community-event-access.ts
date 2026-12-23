import type {Account} from './auth/roles';
import type {CommunityEvent} from './community-events';
import {communityCan,communityRestricted} from './community-permissions';
import {eventHasEnded} from './event-expiry';

export function canReadCommunityEvent(account:Account|null,event:CommunityEvent){
 if(event.deleted_at||eventHasEnded(event))return false;
 const active=Boolean(account?.email_verified&&!communityRestricted(account,'suspend'));
 if(active&&(account?.role==='admin'||(event.author_id===account?.id&&account?.role==='student'&&Boolean(account.college_id))))return true;
 if(event.moderation_hidden||!event.published_at||!['published','cancelled'].includes(event.status))return false;
 if(event.audience==='public')return true;
 if(event.audience==='students')return active&&account?.role==='student'&&Boolean(account.college_id);
 return communityCan(account,'read','intercollege')&&account?.college_id===event.college_id;
}
