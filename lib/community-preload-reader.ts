import 'server-only';
import {accountQuery} from '@/lib/neon/database';
import type {ChatMessage} from '@/lib/chat';

export async function readPreloadedMessages(accountId:string|null,spaces:readonly string[]){
 // One RLS-scoped transaction replaces a message query plus two summary queries
 // per room. Only the same explicit fields as the normal reader are returned.
 const result=await accountQuery(`
 WITH rooms AS MATERIALIZED (
  SELECT room.space,ARRAY(SELECT m.id FROM public.community_messages m
   WHERE m.space=room.space ORDER BY m.created_at DESC LIMIT 100) AS ids
  FROM unnest($1::text[]) AS room(space)
 ), reactions AS MATERIALIZED (
  SELECT room.space,r.* FROM rooms room CROSS JOIN LATERAL public.message_reaction_summary(room.ids) r
 ), votes AS MATERIALIZED (
  SELECT room.space,v.* FROM rooms room CROSS JOIN LATERAL public.message_poll_summary(room.ids) v
 )
 SELECT room.space,coalesce((
  SELECT jsonb_agg(jsonb_build_object(
   'id',m.id,'author_id',m.author_id,'author_name',m.author_name,'author_role',m.author_role,
   'author_college_name',m.author_college_name,'body',m.body,'space',m.space,
   'created_at',to_char(m.created_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
   'reply_to',m.reply_to,'is_reply',m.is_reply,'poll',m.poll,
   'mentioned_colleges',m.mentioned_colleges,'topic_id',m.topic_id,'thread_root_id',m.thread_root_id,
   'reply',(SELECT jsonb_build_object('id',r.id,'author_name',r.author_name,'body',r.body)
    FROM public.community_messages r WHERE r.id=m.reply_to),
   'reactions',coalesce((SELECT jsonb_agg(jsonb_build_object('reaction',r.reaction,'count',r.count,'mine',coalesce(r.mine,false))) FROM reactions r WHERE r.space=room.space AND r.message_id=m.id),'[]'::jsonb),
   'votes',coalesce((SELECT jsonb_agg(jsonb_build_object('option',v.option,'count',v.count,'mine',coalesce(v.mine,false))) FROM votes v WHERE v.space=room.space AND v.message_id=m.id),'[]'::jsonb)
  ) ORDER BY m.created_at) FROM public.community_messages m WHERE m.id=ANY(room.ids)
 ),'[]'::jsonb) AS messages FROM rooms room`,[spaces],accountId);
 return Object.fromEntries(result.rows.map(row=>[row.space,{messages:row.messages as ChatMessage[]}])) as Record<string,{messages:ChatMessage[]}>;
}
