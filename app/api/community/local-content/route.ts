import {accountQuery} from '@/lib/neon/database';
import {localTestingAllowed} from '@/lib/auth/testing';
import {readLocalAdminState} from '@/lib/local-admin-store';
import {defaultSuggestionPrompts} from '@/lib/local-admin-types';
export async function GET(){
 const headers={'Cache-Control':'private, no-store'};
 if(!await localTestingAllowed()){if(!process.env.DATABASE_URL)return Response.json({prompts:defaultSuggestionPrompts,updates:[]},{headers});try{const {rows}=await accountQuery('SELECT public.community_public_content() AS content',[],null);return Response.json(rows[0].content,{headers});}catch{return Response.json({error:'Community updates could not load.'},{status:503,headers});}}
 const state=await readLocalAdminState();return Response.json({prompts:state.prompts??defaultSuggestionPrompts,updates:state.updates.filter(update=>update.published)},{headers});
}
