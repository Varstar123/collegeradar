export const suggestionStatuses=['submitted','reviewing','planned','in-progress','shipped','declined'] as const;
export type Suggestion = {id:string;body:string;author_name:string;created_at:string;upvotes:number;downvotes:number;score:number;my_vote:number;status?:typeof suggestionStatuses[number];admin_reply?:string};
export function rankSuggestions(items:Suggestion[]){return [...items].sort((a,b)=>b.score-a.score || b.upvotes-a.upvotes || a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id));}
