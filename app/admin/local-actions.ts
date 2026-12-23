'use server';
import {getAccount} from '@/lib/auth/server';
import {localTestingAllowed} from '@/lib/auth/testing';
import {mutateLocalAdminState,readLocalAdminState} from '@/lib/local-admin-store';
import {defaultSuggestionPrompts,type CollegeEdit,type SuggestionPrompt} from '@/lib/local-admin-types';
import colleges from '@/lib/cee-directory.json';
import {revalidatePath} from 'next/cache';
async function admin(){
 const account=await getAccount();
 if(!await localTestingAllowed()||!account?.test_mode||account.role!=='admin')throw Error('Local administrator access required.');
 return account;
}
export async function loadAdminWorkspace(){
 await admin();const state=await readLocalAdminState();
 return {...state,prompts:state.prompts??defaultSuggestionPrompts,colleges:colleges.map(college=>({...college,overview:'',address:'',contact_email:'',published:true,...state.colleges[college.id]}))};
}
export async function saveAdminCollege(input:CollegeEdit){
 await admin();
 if(!input||!colleges.some(college=>college.id===input.id))return {error:'Choose a listed college.'};
 const text=(value:unknown,max:number)=>typeof value==='string'?value.trim().slice(0,max):'';
 const name=text(input.name,200),district=text(input.district,100),type=text(input.type,80),url=text(input.url,1000),email=text(input.contact_email,254);
 if(name.length<3||!district||!type)return {error:'Enter a college name, district and ownership type.'};
 try{if(!['http:','https:'].includes(new URL(url).protocol))throw Error();}catch{return {error:'Enter a valid HTTP or HTTPS website URL.'};}
 if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return {error:'Enter a valid contact email.'};
 if(input.btech_course_count!==null&&(!Number.isInteger(input.btech_course_count)||input.btech_course_count<0||input.btech_course_count>100))return {error:'Enter a course count from 0 to 100.'};
 await mutateLocalAdminState(state=>{state.colleges[input.id]={id:input.id,name,district,type,url,contact_email:email,btech_course_count:input.btech_course_count,overview:text(input.overview,4000),address:text(input.address,500),published:Boolean(input.published)};});
 revalidatePath('/');revalidatePath('/colleges/geck');return {};
}
export async function setLocalStudentBlocked(id:string,blocked:boolean){
 await admin();if(typeof id!=='string'||typeof blocked!=='boolean')return {error:'Choose a valid account.'};
 return mutateLocalAdminState(state=>{const user=state.users.find(user=>user.id===id);if(!user||user.kind==='admin')return {error:'Choose a non-admin local test account.'};user.blocked=blocked;return {};});
}
export async function moderateLocalMessage(id:string,removed:boolean){
 await admin();if(typeof id!=='string'||typeof removed!=='boolean')return {error:'Choose a valid message.'};
 return mutateLocalAdminState(state=>{if(!state.messages.some(message=>message.id===id))return {error:'That local message is no longer available.'};delete state.moderation_versions[`message:${id}`];state.removed_messages=state.removed_messages.filter(value=>value!==id);if(removed)state.removed_messages.push(id);return {};});
}
export async function saveSuggestionPrompt(input:SuggestionPrompt){
 await admin();if(!input||typeof input.label!=='string'||typeof input.text!=='string'||input.label.trim().length<2||input.label.length>60||input.text.trim().length<5||input.text.length>500)return {error:'Enter a short label and a suggestion prompt of 5–500 characters.'};
 await mutateLocalAdminState(state=>{const prompts=state.prompts??[...defaultSuggestionPrompts];const id=input.id||crypto.randomUUID();const existing=prompts.findIndex(prompt=>prompt.id===id);const next={id,label:input.label.trim(),text:input.text.trim()};if(existing>=0)prompts[existing]=next;else if(prompts.length<30)prompts.push(next);else throw Error('Use up to 30 suggestion prompts.');state.prompts=prompts;});return {};
}
export async function removeSuggestionPrompt(id:string){
 await admin();if(typeof id!=='string')return {error:'Choose a prompt.'};await mutateLocalAdminState(state=>{state.prompts=(state.prompts??defaultSuggestionPrompts).filter(prompt=>prompt.id!==id);});return {};
}
export async function saveAdminUpdate(input:{id:string;title:string;body:string;published:boolean}){
 const account=await admin();
 if(!input||typeof input.title!=='string'||typeof input.body!=='string'||input.title.trim().length<3||input.title.length>160||input.body.trim().length<5||input.body.length>4000)return {error:'Use a title of 3–160 characters and an update of 5–4,000 characters.'};
 await mutateLocalAdminState(state=>{const now=new Date().toISOString();const existing=state.updates.find(update=>update.id===input.id);const update={id:existing?.id||crypto.randomUUID(),title:input.title.trim(),body:input.body.trim(),published:Boolean(input.published),created_at:existing?.created_at||now,updated_at:now,author:account.display_name};if(existing)Object.assign(existing,update);else state.updates.unshift(update);});return {};
}
export async function removeAdminUpdate(id:string){await admin();if(typeof id!=='string')return {error:'Choose an update.'};await mutateLocalAdminState(state=>{state.updates=state.updates.filter(update=>update.id!==id);});return {};}
