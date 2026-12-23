import 'server-only';
import type {databaseClient} from '@/lib/neon/database';
import type {ChatMessage,ReactionType} from '@/lib/chat';
const fields='id,author_id,author_name,author_role,author_college_name,body,created_at,space,reply_to,is_reply,poll,mentioned_colleges,topic_id,thread_root_id,reply:community_messages!community_messages_reply_to_fkey(id,author_name,body)';
export async function readDatabaseMessages(client:ReturnType<typeof databaseClient>,space:string,topicId?:string):Promise<{messages:ChatMessage[];error?:string}>{
 let query=client.from('community_messages').select(fields).eq('space',space);if(topicId)query=query.eq('topic_id',topicId);
 const {data,error}=await query.order('created_at',{ascending:false}).limit(100);
 if(error)return {messages:[],error:'Conversations could not be loaded. Please try again.'};
 const messages=((data||[]) as ChatMessage[]).reverse();if(!messages.length)return {messages};
 const targets=messages.map(message=>message.id);
 const [reactions,votes]=await Promise.all([client.rpc('message_reaction_summary',{targets}),client.rpc('message_poll_summary',{targets})]);
 if(reactions.error||votes.error)return {messages,error:'Messages loaded, but reactions and poll results are unavailable. Please try again.'};
 return {messages:messages.map(message=>({...message,reactions:(reactions.data||[]).filter((row:{message_id:string})=>row.message_id===message.id).map((row:{reaction:ReactionType;count:number;mine:boolean})=>({reaction:row.reaction,count:Number(row.count),mine:Boolean(row.mine)})),votes:(votes.data||[]).filter((row:{message_id:string})=>row.message_id===message.id).map((row:{option:number;count:number;mine:boolean})=>({option:row.option,count:Number(row.count),mine:Boolean(row.mine)}))}))};
}
