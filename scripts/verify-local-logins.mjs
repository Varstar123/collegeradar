import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {get} from 'node:http';
const {encodeReply}=createRequire(import.meta.url)('next/dist/compiled/react-server-dom-turbopack/client.node');
const origin=process.env.LOCAL_TEST_APP_URL||'http://localhost:3004';
const manifest=JSON.parse(await readFile('.next/server/server-reference-manifest.json','utf8'));
let cookie='';const jar=new Map();
async function request(path,options={}){
 const response=await fetch(origin+path,{...options,redirect:'manual',headers:{origin,cookie,...options.headers}});
 for(const header of response.headers.getSetCookie()){const pair=header.split(';')[0];const split=pair.indexOf('=');jar.set(pair.slice(0,split),pair.slice(split+1));}cookie=[...jar].map(([key,value])=>`${key}=${value}`).join('; ');
 return response;
}
async function action(name,args){
 const entry=Object.entries(manifest.node).find(([,value])=>value.exportedName===name);assert.ok(entry,name);
 const body=await encodeReply(args);
 const response=await request('/community',{method:'POST',headers:{'next-action':entry[0],...(typeof body==='string'?{'content-type':'text/plain;charset=UTF-8'}:{})},body});
 const line=(await response.text()).split('\n').find(value=>/^1:/.test(value));assert.ok(line,`${name} result HTTP ${response.status}`);
 return JSON.parse(line.slice(2),(_,value)=>value==='$undefined'?undefined:value);
}
async function login(email,password){const form=new FormData();form.set('email',email);form.set('password',password);form.set('overlay','true');return action('authenticate',['login',{},form]);}
try{
 assert.ok((await login('admin@collegeradar.test','wrong-password')).error);
 for(const [name,role] of [['guest','member'],['student','student'],['alumni','member'],['faculty','faculty'],['admin','admin']]){
  cookie='';jar.clear();assert.equal((await login(`${name}@collegeradar.test`,'RadarLocal!2026')).success,true);
  const response=await request('/api/account');assert.equal(response.status,200);const profile=await response.json();assert.equal(profile.role,role);
  if(name==='guest')assert.equal(profile.college,null);
  const preloadResponse=await request('/api/community/preload');assert.equal(preloadResponse.status,200);assert.match(preloadResponse.headers.get('cache-control'),/no-store/);const preload=await preloadResponse.json();assert.ok(preload.rooms.global);assert.equal(Boolean(preload.rooms.intercollege),['student','faculty','admin'].includes(name));for(const room of Object.values(preload.rooms)){assert.ok(!room.error);assert.ok(Array.isArray(room.messages));}
  console.log(`PASS ${name}: preload includes only authorized conversations.`);
  assert.equal(Boolean((await action('loadSurvey',[])).college),name==='student');
  const admin=await request('/admin');if(name==='admin'){assert.equal(admin.status,307);assert.ok(admin.headers.get('location').includes('profile=admin-colleges'));}else{assert.equal(admin.status,200);assert.match(await admin.text(),/Administrator access required/);}
  if(name==='admin'){
   const form=new FormData();assert.match((await action('assignRole',[{},form])).error,/cannot change live accounts/);
   assert.match((await action('verifyEnrollment',[{},form])).error,/cannot change live enrollment/);
  }
  console.log(`PASS ${name}: local login, correct profile, survey permissions and admin access.`);
 }
 const remoteStatus=await new Promise((resolve,reject)=>{get(origin+'/api/account',{headers:{host:'example.com',cookie}},response=>{response.resume();resolve(response.statusCode);}).on('error',reject);});
 assert.equal(remoteStatus,401);
 console.log('PASS incorrect password and non-localhost access rejected. No Neon accounts or production data created.');
 process.exit(0);
}catch(error){console.error(error);process.exit(1);}
