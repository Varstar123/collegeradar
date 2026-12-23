'use server';
import {getAccount} from '@/lib/auth/server';
import {accountQuery} from '@/lib/neon/database';
import {communityRestricted} from '@/lib/community-permissions';
export type CollegeMention={id:string;space:string;body:string;author_name:string;created_at:string;unread:boolean;topic_id:string|null};
export async function readCollegeMentions():Promise<{mentions:CollegeMention[];error?:string}>{
 const account=await getAccount();
 if(!account?.email_verified||!account.college_id||!['student','faculty'].includes(account.role)||communityRestricted(account,'suspend'))return {mentions:[]};
 if(account.test_mode)return {mentions:[],error:'College notifications require a real verified account.'};
 try{const {rows}=await accountQuery(`SELECT m.id,m.space,m.body,m.author_name,m.created_at,m.topic_id,
 NOT EXISTS(SELECT 1 FROM public.community_mention_reads r WHERE r.message_id=m.id AND r.user_id=$1) AS unread
 FROM public.community_messages m WHERE m.mentioned_colleges @> ARRAY[$2]::text[] AND m.author_id<>$1
 AND NOT m.moderation_hidden ORDER BY m.created_at DESC,m.id DESC LIMIT 50`,[account.id,account.college_id],account.id);return {mentions:rows as CollegeMention[]};}
 catch{return {mentions:[],error:'College mentions could not be loaded. Please retry.'};}
}
export async function acknowledgeCollegeMention(id:string){
 const account=await getAccount();if(!account?.email_verified||account.test_mode||typeof id!=='string'||!/^[0-9a-f-]{36}$/i.test(id))return {error:'Mention unavailable.'};
 try{await accountQuery('INSERT INTO public.community_mention_reads(user_id,message_id) VALUES($1,$2) ON CONFLICT DO NOTHING',[account.id,id],account.id);return {};}
 catch{return {error:'Mention could not be marked as read.'};}
}
