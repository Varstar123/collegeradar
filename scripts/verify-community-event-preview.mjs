import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import sharp from 'sharp';
import {createRequire} from 'node:module';
import {randomUUID} from 'node:crypto';

const origin=process.env.LOCAL_TEST_APP_URL||'http://localhost:3000';assert(['localhost','127.0.0.1'].includes(new URL(origin).hostname),'Local preview only');
const manifest=JSON.parse(await readFile(process.env.LOCAL_TEST_MANIFEST||'.next/dev/server/server-reference-manifest.json','utf8'));
const {encodeReply}=createRequire(import.meta.url)('next/dist/compiled/react-server-dom-turbopack/client.node');
function session(){
 const jar=new Map();
 const request=async(path,options={})=>{const response=await fetch(origin+path,{...options,redirect:'manual',headers:{origin,cookie:[...jar].map(([key,value])=>`${key}=${value}`).join('; '),...options.headers}});for(const header of response.headers.getSetCookie()){const pair=header.split(';')[0],i=pair.indexOf('=');jar.set(pair.slice(0,i),pair.slice(i+1));}return response;};
 const action=async(name,args)=>{const entry=Object.entries(manifest.node).find(([,v])=>v.exportedName===name);assert(entry,`Compile ${name} by opening Events first`);const body=await encodeReply(args);const response=await request('/community',{method:'POST',headers:{'next-action':entry[0],...(typeof body==='string'?{'content-type':'text/plain;charset=UTF-8'}:{})},body});assert.equal(response.status,200);const line=(await response.text()).split('\n').findLast(line=>/^1:\{/.test(line));assert(line,`${name} result`);return JSON.parse(line.slice(2));};
 const login=async email=>{const form=new FormData();form.set('email',email);form.set('password','RadarLocal!2026');form.set('overlay','true');assert((await action('authenticate',['login',{},form])).success);assert((await(await request('/api/community/access')).json()).account?.test_mode);};
 return {request,action,login};
}
const student=session(),member=session(),faculty=session(),guest=session();
await student.login('student@collegeradar.test');await member.login('guest@collegeradar.test');await faculty.login('faculty@collegeradar.test');
const title=`QA preview: Campus makers evening ${randomUUID().slice(0,6)}`,images=[];
const poster=async i=>sharp({create:{width:640,height:800,channels:3,background:['#156f65','#a34f24','#344d8c'][i-1]}}).png().toBuffer();
const bytes=await poster(1);
for(const client of [member,faculty,guest])assert.equal((await client.request('/api/community/posters',{method:'POST',headers:{'content-type':'image/png','x-poster-alt':'Forbidden upload test'},body:bytes})).status,403);
assert.equal((await student.request('/api/community/posters',{method:'POST',headers:{'content-type':'image/png','x-poster-alt':'Invalid image data'},body:Buffer.from('not an image')})).status,400);
for(let i=1;i<=3;i++){
 const response=await student.request('/api/community/posters',{method:'POST',headers:{'content-type':'image/png','x-poster-alt':encodeURIComponent(`Local preview poster ${i}: campus makers evening. Not a real event.`)},body:await poster(i)});
 const result=await response.json();assert.equal(response.status,200,JSON.stringify(result));assert(result.id);images.push(result.id);
}
const input={title,description:'This is a local preview event for testing CollegeRadar event cards. Explore the three posters, expand an image, and switch between them with the round selectors. This description is deliberately long enough to verify the Read more interaction. This is not a real event and the registration link is a harmless example.',organizer:'QA preview team',venue:'Preview campus hall',starts_at:'2026-11-06T12:30:00.000Z',ends_at:'2026-11-06T15:30:00.000Z',registration_url:'https://example.com/register',registration_deadline:null,price:'Preview only',audience:'students',poster_id:images[0],image_ids:images};
for(const client of [member,faculty,guest])assert((await client.action('saveEvent',[input])).error);
assert((await student.action('saveEvent',[{...input,image_ids:[...images,randomUUID()]}])).error);
assert((await student.action('saveEvent',[{...input,registration_url:'javascript:alert(1)'}])).error);
const saved=await student.action('saveEvent',[input]);assert(saved.id,saved.error);input.id=saved.id;
for(const client of [member,faculty,guest]){
 assert(!(await client.action('eventFeed',[])).events.some(row=>row.id===saved.id));
 for(const image of images)assert.equal((await client.request(`/api/community/posters/${image}`)).status,404);
 assert((await client.action('reactToEvent',[saved.id,'heart',true])).error);
}
assert.equal((await student.action('eventFeed',[])).events.find(row=>row.id===saved.id).images.length,3);
input.audience='public';assert(!(await student.action('saveEvent',[input])).error);
assert((await guest.action('eventFeed',[])).events.some(row=>row.id===saved.id));
assert.equal((await guest.request(`/api/community/posters/${images[2]}`)).status,200);
assert(!(await member.action('reactToEvent',[saved.id,'heart',true])).error);assert(!(await member.action('reactToEvent',[saved.id,'heart',true])).error);
let event=(await student.action('eventFeed',[])).events.find(row=>row.id===saved.id);assert.equal(event.reactions.find(row=>row.reaction==='heart').count,1);
assert(!(await member.action('reactToEvent',[saved.id,'heart',false])).error);
input.audience='students';assert(!(await student.action('saveEvent',[input])).error);
assert.equal((await guest.request(`/api/community/posters/${images[2]}`)).status,404);
await mkdir('.local',{recursive:true});
await writeFile('.local/community-event-preview-fixture.json',JSON.stringify({id:saved.id,title,images,input},null,2));
console.log('PASS preview: 3 sanitized uploads, invalid/non-student upload rejection, student-only creation, audience/image isolation, public registration visibility, reaction idempotence/removal and audience revocation. Saved local QA fixture for browser verification.');
