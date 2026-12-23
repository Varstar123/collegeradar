import 'server-only';
import {readFile} from 'node:fs/promises';
import {createHmac,timingSafeEqual} from 'node:crypto';
import {readLocalAdminState,mutateLocalAdminState} from '@/lib/local-admin-store';
import { cookies } from 'next/headers';
import {headers} from 'next/headers';
import {localTestAccounts,localTestPassword} from './test-credentials';
import type { Account } from './roles';
import colleges from '@/lib/colleges.json';
import {testingEnabled} from './testing-config';
export {testingEnabled} from './testing-config';
export async function localTestingAllowed(){
 if(!testingEnabled())return false;
 const host=(await headers()).get('host')||'';
 try{return ['localhost','127.0.0.1','[::1]'].includes(new URL(`http://${host}`).hostname);}catch{return false;}
}
export async function startCredentialTestAccount(email:string,password:string){
 if(!await localTestingAllowed())return false;
 let adminEmail:string=localTestAccounts.find(account=>account.kind==='admin')!.email;
 let adminPassword=localTestPassword;
 try{
  const source=await readFile('testcredentials.txt','utf8');
  adminEmail=source.match(/\|\s*Admin\s*\|\s*`?([^\s`|]+)`?\s*\|/i)?.[1]||adminEmail;
  adminPassword=source.match(/(?:admin\s+)?password\s*:\s*`?([^\r\n`]+)/i)?.[1]?.trim()||adminPassword;
 }catch(error){if((error as NodeJS.ErrnoException).code!=='ENOENT')throw error;}
 const account=localTestAccounts.find(account=>account.kind==='admin'?email===adminEmail:account.email===email);
 if(!account||password!==(account.kind==='admin'?adminPassword:localTestPassword))return false;
 if((await readLocalAdminState()).users.some(user=>user.id===`test-${account.kind}`&&user.blocked))return false;
 const form=new FormData();form.set('account_kind',account.kind);form.set('name',account.name);
 return startTestAccount(form);
}
export async function testAccount():Promise<Account|null>{
 if(!await localTestingAllowed())return null;
 const store=await cookies();const raw=store.get('cr_test_account')?.value;if(!raw)return null;
 const secret=process.env.NEON_AUTH_COOKIE_SECRET;const signature=store.get('cr_test_account_sig')?.value;
 if(!secret||!signature||!/^[a-f0-9]{64}$/.test(signature))return null;
 const expected=createHmac('sha256',secret).update(raw).digest('hex');
 if(signature.length!==expected.length||!timingSafeEqual(Buffer.from(signature),Buffer.from(expected)))return null;
 try{const value=JSON.parse(raw);const localUser=(await readLocalAdminState()).users.find(user=>user.id===`test-${value.kind}`);if(localUser?.blocked)return null;if(!['student','faculty','alumni','plus_two','parent','admin'].includes(value.kind))return null;
 return {id:`test-${value.kind}`,display_name:String(value.name||'Test user').slice(0,80),role:value.kind==='admin'?'admin':value.kind==='student'?'student':value.kind==='faculty'?'faculty':'member',account_kind:value.kind,college_id:['student','faculty','alumni'].includes(value.kind)?value.college:null,email_verified:true,student_verified_until:'2099-01-01T00:00:00Z',test_mode:true,community_muted_until:localUser?.community_muted_until,community_suspended_until:localUser?.community_suspended_until,community_access_version:localUser?.community_access_version??1};}catch{return null;}
}
export async function startTestAccount(form:FormData){
 if(!await localTestingAllowed())return false;
 const kind=String(form.get('account_kind')||'student');
 if(!['student','faculty','alumni','plus_two','parent','admin'].includes(kind))return false;
 const entered=String(form.get('requested_college')||'').trim().toLowerCase();
 const college=colleges.find(c=>c.name.toLowerCase()===entered||c.short.toLowerCase()===entered)?.id||'geck';
 const secret=process.env.NEON_AUTH_COOKIE_SECRET;if(!secret)return false;
 const name=String(form.get('name')||'Test user').trim().slice(0,80)||'Test user';
 const raw=JSON.stringify({kind,name,college});const store=await cookies();
 const options={httpOnly:true,sameSite:'lax' as const,path:'/',maxAge:86400};
 store.set('cr_test_account',raw,options);store.set('cr_test_account_sig',createHmac('sha256',secret).update(raw).digest('hex'),options);
 await mutateLocalAdminState(state=>{const existing=state.users.find(user=>user.id===`test-${kind}`);const value={id:`test-${kind}`,name,email:localTestAccounts.find(account=>account.kind===kind)?.email||'',kind,college:['student','faculty','alumni'].includes(kind)?college:null,last_seen:new Date().toISOString(),blocked:existing?.blocked||false};if(existing)Object.assign(existing,value);else state.users.push(value);});
 store.delete('cr_test_survey');store.delete('cr_test_messages');store.delete('cr_test_suggestions');return true;
}
