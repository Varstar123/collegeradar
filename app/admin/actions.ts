'use server';
import * as local from './local-actions';
import {getAccount} from '@/lib/auth/server';
import {communityCan} from '@/lib/community-permissions';
import {accountQuery} from '@/lib/neon/database';
import {revalidatePath} from 'next/cache';
import type {CollegeEdit,SuggestionPrompt} from '@/lib/local-admin-types';
type Workspace=Awaited<ReturnType<typeof local.loadAdminWorkspace>>&{local:boolean};
async function administrator(){const account=await getAccount();if(!account||!communityCan(account,'moderate','global'))throw Error('Administrator access required.');return account;}
async function change(operation:string,input:unknown){
 const account=await administrator();
 try{await accountQuery('SELECT public.community_admin_change($1,$2)',[operation,JSON.stringify(input)],account.id);revalidatePath('/');revalidatePath('/community');revalidatePath('/colleges/geck');return {};}
 catch(error){return {error:(error as {code?:string}).code==='P0001'?(error as Error).message:'That change could not be saved. Check the fields and try again.'};}
}
export async function loadAdminWorkspace():Promise<Workspace>{
 const account=await administrator();if(account.test_mode)return {...await local.loadAdminWorkspace(),local:true};
 const {rows}=await accountQuery('SELECT public.community_admin_workspace() AS workspace',[],account.id);return rows[0].workspace;
}
export async function saveAdminCollege(input:CollegeEdit){return (await administrator()).test_mode?local.saveAdminCollege(input):change('college',input);}
export async function setLocalStudentBlocked(id:string,blocked:boolean,reason=''){return (await administrator()).test_mode?local.setLocalStudentBlocked(id,blocked):change('restrict',{id,blocked,reason});}
export async function moderateLocalMessage(id:string,removed:boolean,reason=''){return (await administrator()).test_mode?local.moderateLocalMessage(id,removed):change('message',{id,removed,reason});}
export async function saveSuggestionPrompt(input:SuggestionPrompt){return (await administrator()).test_mode?local.saveSuggestionPrompt(input):change('prompt',input);}
export async function removeSuggestionPrompt(id:string){return (await administrator()).test_mode?local.removeSuggestionPrompt(id):change('remove-prompt',{id});}
export async function saveAdminUpdate(input:{id:string;title:string;body:string;published:boolean}){return (await administrator()).test_mode?local.saveAdminUpdate(input):change('update',input);}
export async function removeAdminUpdate(id:string){return (await administrator()).test_mode?local.removeAdminUpdate(id):change('remove-update',{id});}
export async function setPublisherGrant(id:string,college:string,enabled:boolean,reason:string){const account=await administrator();if(account.test_mode)return {error:'Publisher verification is managed on hosted accounts.'};return change('publisher',{id,college,enabled,reason});}
