import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';

const origin=process.env.LOCAL_TEST_APP_URL||'http://localhost:3000';
assert(['localhost','127.0.0.1','[::1]'].includes(new URL(origin).hostname),'Run against a local preview only.');
const manifestPath=process.env.LOCAL_TEST_MANIFEST||'.next/dev/server/server-reference-manifest.json';
const manifest=JSON.parse(await readFile(manifestPath,'utf8'));
const {encodeReply}=createRequire(import.meta.url)('next/dist/compiled/react-server-dom-turbopack/client.node');
async function action(name,args){
 const entry=Object.entries(manifest.node).find(([,value])=>value.exportedName===name);
 assert.ok(entry,`${name} must be compiled: open /community first.`);
 const body=await encodeReply(args);
 // No cookies: this exercises the actual anonymous server-action boundary.
 const response=await fetch(origin+'/community',{method:'POST',headers:{origin,'next-action':entry[0],...(typeof body==='string'?{'content-type':'text/plain;charset=UTF-8'}:{})},body});
 assert.equal(response.status,200);
 const line=(await response.text()).split('\n').findLast(value=>/^1:\{/.test(value));
 assert.ok(line,`${name} returned a result`);
 return JSON.parse(line.slice(2),(_,value)=>value==='$undefined'?undefined:value);
}
const before=await action('readMessages',['global']);
assert(!before.error,before.error);
const preloadResponse=await fetch(origin+'/api/community/preload');
assert.equal(preloadResponse.status,200);
const preload=await preloadResponse.json();
assert.equal(preload.key,'anonymous');
assert(!preload.rooms.intercollege,'Anonymous preload cannot contain Intercollege');
assert.deepEqual(preload.rooms.global.messages.map(row=>row.id),before.messages.map(row=>row.id),'Preload and normal reads must use the same data source');
assert.match((await action('readMessages',['intercollege'])).error,/restricted/i);
assert.match((await action('sendMessage',['global','Anonymous posting must be rejected'])).error,/sign in/i);
const after=await action('readMessages',['global']);
assert.deepEqual(after.messages.map(row=>row.id),before.messages.map(row=>row.id),'Rejected sends must not create messages');
console.log('PASS anonymous Global reads, consistent preload, private-room denial, and server-side send rejection with no new messages.');
