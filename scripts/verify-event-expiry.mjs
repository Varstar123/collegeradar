import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),swc=require('next/dist/build/swc');await swc.loadBindings();
function load(file,imports={}){const module={exports:{}};vm.runInNewContext(swc.transformSync(fs.readFileSync(file,'utf8'),{filename:file,jsc:{parser:{syntax:'typescript'},target:'es2022'},module:{type:'commonjs'}}).code,{module,exports:module.exports,require:name=>{assert(name in imports,`Unexpected import ${name}`);return imports[name];},Date,Request,Response,console,process:{env:{DATABASE_URL:'postgres://unused'}},Buffer});return module.exports;}
const expiry=load('lib/event-expiry.ts');
const now=Date.parse('2026-11-06T18:30:00Z'),ended={id:'ended',ends_at:new Date(now).toISOString(),images:[{id:'exclusive'},{id:'shared'}]},future={id:'future',ends_at:new Date(now+1).toISOString(),images:[{id:'shared'}]};
assert(expiry.eventHasEnded(ended,now));assert(!expiry.eventHasEnded(future,now));
const state={events:[ended,future],poster_assets:[{id:'exclusive',object_key:'expired.webp'},{id:'shared',object_key:'future.webp'}],poster_deletions:[],event_saves:{ended:['reader'],future:['reader']},reactions:{'event:ended':{},'event:future':{}},moderation_versions:{'event:ended':'decision'},reports:[{target_kind:'event',target_id:'ended',evidence:{body:'Expired evidence'}}]};
assert.equal(expiry.expireLocalEvents(state,now),1);assert.deepEqual(state.events.map(row=>row.id),['future']);
assert.equal(state.event_saves.ended,undefined);assert.equal(state.reactions['event:ended'],undefined);assert.equal(state.reports[0].evidence,null);
assert.equal(state.poster_deletions.length,1);assert.equal(state.poster_deletions[0].id,'exclusive');assert.equal(state.poster_assets[0].id,'shared');
assert.equal(expiry.expireLocalEvents(state,now),0);

const {runEventCleanup}=load('lib/event-cleanup-worker.ts');
const queries=[];
let fail=true;
const query=async(sql)=>{queries.push(sql);if(sql.startsWith('SELECT'))return {rows:[{removed:1}]};if(sql.includes('RETURNING'))return {rows:[{asset_id:'asset',object_key:'key',lease_token:'lease'}]};return {rows:[]};};
let result=await runEventCleanup(query,async()=>{if(fail)throw Error('Storage unavailable');});assert.equal(result.imagesPending,1);assert(queries.some(sql=>sql.includes('attempts=attempts+1')));
queries.length=0;fail=false;result=await runEventCleanup(query,async()=>{});assert.equal(result.imagesDeleted,1);assert(queries.some(sql=>sql.startsWith('DELETE')));

const triggers=await import('@neon/functions/triggers');
let work=0;
class FakePool{on(){}query(){throw Error('Rejected requests cannot query the database');}}
const handler=load('event-cleanup.ts',{'pg':{Pool:FakePool},'@neon/functions':{attachDatabasePool:()=>{}},'@neon/functions/triggers':triggers,'files-sdk':{Files:class{}},'files-sdk/neon':{neon:()=>{}},'./lib/event-cleanup-worker':{runEventCleanup:async()=>{work++;return {eventsDeleted:0,imagesDeleted:0,imagesPending:0};}}}).default;
assert.equal((await handler.fetch(new Request('https://cleanup.example',{method:'POST'}))).status,401);
assert.equal((await handler.fetch(new Request('https://cleanup.example'))).status,405);assert.equal(work,0);
const body={version:1,invocation_id:'test-invocation',trigger:{type:'schedule',id:'test-trigger',name:'community-event-expiry'},data:{scheduled_at:new Date().toISOString()}};
assert.equal((await handler.fetch(new Request('https://cleanup.example',{method:'POST',headers:{'x-neon-trigger-invocation-id':'test-invocation','content-type':'application/json'},body:JSON.stringify(body)}))).status,200);assert.equal(work,1);
console.log('PASS expiry boundary, future/shared-media preservation, local record cleanup, idempotence, storage retries and scheduled-handler request validation. No stored files changed.');
