import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),swc=require('next/dist/build/swc');await swc.loadBindings();
function load(file,imports={}){const module={exports:{}};vm.runInNewContext(swc.transformSync(fs.readFileSync(file,'utf8'),{filename:file,jsc:{parser:{syntax:'typescript'},target:'es2022'},module:{type:'commonjs'}}).code,{module,exports:module.exports,require:()=>imports});return module.exports;}
const policy={...load('lib/community-permissions.ts'),...load('lib/event-expiry.ts')},{canReadCommunityEvent:canRead}=load('lib/community-event-access.ts',policy);
const event={author_id:'creator',audience:'students',status:'published',published_at:new Date().toISOString(),college_id:'geck'};
for(const role of ['member','faculty','admin','student']){
 const account={id:role,role,college_id:role==='member'?null:'cet',email_verified:true};
 assert.equal(policy.communityCan(account,'submit-event','events'),role==='student');
 assert.equal(canRead(account,event),['student','admin'].includes(role));
 assert(canRead(account,{...event,audience:'public'}));
}
assert(!canRead(null,event));assert(canRead(null,{...event,audience:'public'}));
assert(!canRead({id:'creator',role:'member',email_verified:true,college_id:'geck'},event),'Former student owners lose student-only access');
const student={id:'student',role:'student',college_id:'cet',email_verified:true};
assert(!canRead({...student,email_verified:false},event));assert(!canRead({...student,college_id:null},event));
assert(!canRead({...student,community_suspended_until:new Date(Date.now()+3600000).toISOString()},event));
assert(canRead({...student,community_muted_until:new Date(Date.now()+3600000).toISOString()},event));
assert(!policy.communityCan({...student,community_muted_until:new Date(Date.now()+3600000).toISOString()},'submit-event','events'));
assert(!canRead(student,{...event,moderation_hidden:true}));assert(!canRead(null,{...event,audience:'public',status:'draft'}));
console.log('PASS local event policy: student-only creators, all role groups, cross-campus readers, anonymous/public, verification, mute/suspension, moderation and former-student revocation.');
