import 'server-only';
import { cookies } from 'next/headers';
import type { Account } from './roles';
import colleges from '@/lib/colleges.json';
export function testingEnabled(){return process.env.COLLEGERADAR_TEST_MODE==='true' || (process.env.NODE_ENV==='development' && process.env.COLLEGERADAR_TEST_MODE!=='false');}
export async function testAccount():Promise<Account|null>{
 if(!testingEnabled())return null;
 const raw=(await cookies()).get('cr_test_account')?.value;if(!raw)return null;
 try{const value=JSON.parse(raw);if(!['student','faculty','alumni','plus_two','parent'].includes(value.kind))return null;
 return {id:`test-${value.kind}`,display_name:String(value.name||'Test user').slice(0,80),role:value.kind==='student'?'student':value.kind==='faculty'?'faculty':'member',account_kind:value.kind,college_id:['student','faculty','alumni'].includes(value.kind)?value.college:null,email_verified:true,student_verified_until:'2099-01-01T00:00:00Z',test_mode:true};}catch{return null;}
}
export async function startTestAccount(form:FormData){
 const kind=String(form.get('account_kind')||'student');
 if(!['student','faculty','alumni','plus_two','parent'].includes(kind))return false;
 const entered=String(form.get('requested_college')||'').trim().toLowerCase();
 const college=colleges.find(c=>c.name.toLowerCase()===entered||c.short.toLowerCase()===entered)?.id||'geck';
 const store=await cookies();store.set('cr_test_account',JSON.stringify({kind,name:String(form.get('name')||'Test user').trim().slice(0,80)||'Test user',college}),{httpOnly:true,sameSite:'lax',path:'/',maxAge:86400});
 store.delete('cr_test_survey');store.delete('cr_test_messages');store.delete('cr_test_suggestions');return true;
}
