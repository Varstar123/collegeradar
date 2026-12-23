export const questionTags=['admissions','courses','fees','campus-life','career-guidance'] as const;
export type Question={id:string;root_id:string;title:string;tag:typeof questionTags[number];college_id:string|null;author_name:string;body:string;created_at:string;accepted_message_id:string|null;reply_count:number;mine:boolean;saved:boolean;following:boolean};
export type StoredQuestion=Omit<Question,'author_name'|'body'|'reply_count'|'mine'|'saved'|'following'>&{author_id:string};
