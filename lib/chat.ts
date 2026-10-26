export const reactionTypes=['heart','thumbsup','laugh'] as const;
export type ReactionType=typeof reactionTypes[number];
export type ChatMessage={id:string;author_id:string;author_name:string;author_role:string;author_college_name?:string|null;body:string;created_at:string;space?:string;reply_to?:string|null;is_reply?:boolean;reply?:{id:string;author_name:string;body:string}|null;poll?:{options:string[]}|null;reactions?:{reaction:ReactionType;count:number;mine:boolean}[];votes?:{option:number;count:number;mine:boolean}[]};
