import type {CommunityEvent,PosterAsset} from './community-events';
export type PosterDeletion=Pick<PosterAsset,'id'|'object_key'>;
import type {StoredQuestion} from './community-questions';
import type {Suggestion} from './suggestions';
import type {College} from './colleges';
import type {ChatMessage} from './chat';
import type {StoredCollegeReview} from './college-reviews';
import type {StoredReport,Decision,Appeal} from './community-moderation';
export type AdminSection='colleges'|'moderation'|'questions'|'updates';
export type CollegeEdit=Pick<College,'id'|'name'|'district'|'type'|'url'> & {btech_course_count:number|null;overview:string;address:string;contact_email:string;published:boolean};
export type LocalStudent={id:string;name:string;email:string;kind:string;college:string|null;last_seen:string;blocked:boolean;community_muted_until?:string|null;community_suspended_until?:string|null;community_access_version?:number};
export type SuggestionPrompt={id:string;label:string;text:string};
export type AdminUpdate={id:string;title:string;body:string;created_at:string;updated_at:string;published:boolean;author:string};
export type LocalAdminState={version:1;colleges:Partial<Record<string,CollegeEdit>>;users:LocalStudent[];messages:ChatMessage[];removed_messages:string[];reactions:Record<string,Record<string,string[]>>;votes:Record<string,Record<string,number>>;prompts:SuggestionPrompt[]|null;updates:AdminUpdate[];college_reviews:StoredCollegeReview[];reports:StoredReport[];decisions:Decision[];appeals:Appeal[];removed_reviews:string[];removed_suggestions:string[];suggestions:(Suggestion&{author_id:string})[];suggestion_votes:Record<string,Record<string,number>>;moderation_versions:Record<string,string>;topics:StoredQuestion[];topic_preferences:Record<string,Record<string,{saved:boolean;following:boolean}>>;events:CommunityEvent[];event_saves:Record<string,string[]>;poster_deletions:PosterDeletion[];poster_assets:PosterAsset[]};
export const defaultSuggestionPrompts:SuggestionPrompt[]=[
 {id:'compare',label:'Compare colleges',text:'Add a side-by-side college comparison with fees, courses and student ratings.'},
 {id:'photos',label:'Campus photos',text:'Let verified students share recent campus photos and facility updates.'},
 {id:'reminders',label:'Admission reminders',text:'Add reminders for important admission dates and application deadlines.'},
];
