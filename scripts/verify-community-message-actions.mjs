import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {createRequire} from 'node:module';

const origin=process.env.LOCAL_TEST_APP_URL||'http://localhost:3000';
assert(['localhost','127.0.0.1','[::1]'].includes(new URL(origin).hostname),'Local preview only.');
const manifest=JSON.parse(await readFile(process.env.LOCAL_TEST_MANIFEST||'.next/dev/server/server-reference-manifest.json','utf8'));
const {encodeReply}=createRequire(import.meta.url)('next/dist/compiled/react-server-dom-turbopack/client.node');
function session(){
 const jar=new Map();
 const request=async(path,options={})=>{
  const response=await fetch(origin+path,{...options,redirect:'manual',headers:{origin,cookie:[...jar].map(([key,value])=>`${key}=${value}`).join('; '),...options.headers}});
  for(const header of response.headers.getSetCookie()){const pair=header.split(';')[0],split=pair.indexOf('=');jar.set(pair.slice(0,split),pair.slice(split+1));}
  return response;
 };
 const action=async(name,args)=>{
  const entry=Object.entries(manifest.node).find(([,value])=>value.exportedName===name);assert.ok(entry,`${name}: open /community first`);
  const body=await encodeReply(args);
  const response=await request('/community',{method:'POST',headers:{'next-action':entry[0],...(typeof body==='string'?{'content-type':'text/plain;charset=UTF-8'}:{})},body});
  assert.equal(response.status,200,`${name} HTTP status`);
  const line=(await response.text()).split('\n').findLast(value=>/^1:\{/.test(value));assert.ok(line,`${name} result`);
  return JSON.parse(line.slice(2),(_,value)=>value==='$undefined'?undefined:value);
 };
 const login=async email=>{
  const form=new FormData();form.set('email',email);form.set('password','RadarLocal!2026');form.set('overlay','true');
  assert.equal((await action('authenticate',['login',{},form])).success,true);
  const access=await (await request('/api/community/access')).json();
  assert.equal(access.account?.test_mode,true,'Only preview accounts may create fixtures');
 };
 return {action,login};
}
const owner=session(),other=session();
await owner.login('student@collegeradar.test');await other.login('guest@collegeradar.test');
const marker=`QA TC03 server ${randomUUID()}`;
let originalId,replyId;
const messages=async client=>{const result=await client.action('readMessages',['global']);assert(!result.error,result.error);return result.messages;};
try{
 assert(!(await owner.action('sendMessage',['global',`${marker} original`])).error);
 originalId=(await messages(owner)).find(row=>row.body===`${marker} original`)?.id;assert(originalId);
 await other.action('deleteCommunityMessage',[originalId]);
 assert((await messages(other)).some(row=>row.id===originalId),'Other users cannot delete the original through a direct action');
 assert(!(await other.action('sendMessage',['global',`${marker} reply`,originalId])).error);
 const reply=(await messages(owner)).find(row=>row.body===`${marker} reply`);assert(reply);replyId=reply.id;
 const anonymous=session();
 assert.match((await anonymous.action('deleteCommunityMessage',[replyId])).error,/sign in/i);
 assert.equal(reply.reply_to,originalId);assert.equal(reply.reply?.id,originalId);
 assert.equal((await other.action('findChatMessage',[originalId,'global'])).message.id,originalId);
 assert(!(await owner.action('deleteCommunityMessage',[originalId])).error);
 for(const client of [owner,other]){
  const feed=await messages(client);assert(!feed.some(row=>row.id===originalId));
  const surviving=feed.find(row=>row.id===replyId);assert(surviving);assert(surviving.is_reply);assert.equal(surviving.reply,null);
 }
 assert.equal((await other.action('findChatMessage',[originalId,'global'])).message,undefined);
 assert.match((await other.action('sendMessage',['global',`${marker} invalid reply`,originalId])).error,/no longer available/i);
 console.log('PASS direct-action ownership enforcement, cross-user replies, original lookup, deletion propagation, surviving replies, and rejection of replies to a deleted message.');
}finally{
 if(replyId)await other.action('deleteCommunityMessage',[replyId]);
 if(originalId)await owner.action('deleteCommunityMessage',[originalId]);
}
