import 'server-only';
import {mkdir,readFile,writeFile,rename} from 'node:fs/promises';
import path from 'node:path';
import type {LocalAdminState} from './local-admin-types';
function statePath(){
 const folder=path.resolve(process.cwd(),'.local');
 const file=path.resolve(folder,process.env.COLLEGERADAR_LOCAL_STORE||'admin-state.json');
 if(!file.startsWith(folder+path.sep))throw Error('Local admin storage must stay inside .local');
 return file;
}
const empty=():LocalAdminState=>({version:1,colleges:{},users:[],messages:[],removed_messages:[],reactions:{},votes:{},prompts:null,updates:[],college_reviews:[],reports:[],decisions:[],appeals:[],removed_reviews:[],removed_suggestions:[],suggestions:[],suggestion_votes:{},moderation_versions:{},topics:[],topic_preferences:{},events:[],event_saves:{},poster_deletions:[],poster_assets:[]});
export async function readLocalAdminState():Promise<LocalAdminState>{
 try{const value=JSON.parse(await readFile(statePath(),'utf8'));if(value.version!==1)throw Error('Unsupported local admin state');return {...empty(),...value};}
 catch(error){if((error as NodeJS.ErrnoException).code==='ENOENT')return empty();throw error;}
}
const globalState=globalThis as typeof globalThis & {crLocalAdminQueue?:Promise<unknown>};
export function mutateLocalAdminState<T>(change:(state:LocalAdminState)=>T|Promise<T>):Promise<T>{
 const task=(globalState.crLocalAdminQueue||Promise.resolve()).then(async()=>{
  const state=await readLocalAdminState();const result=await change(state);
  const file=statePath();await mkdir(path.dirname(file),{recursive:true});
  const temporary=`${file}.${crypto.randomUUID()}.tmp`;await writeFile(temporary,JSON.stringify(state,null,2),{mode:0o600});await rename(temporary,file);
  return result;
 });
 globalState.crLocalAdminQueue=task.catch(()=>{});return task;
}
