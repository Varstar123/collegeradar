import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),swc=require('next/dist/build/swc');await swc.loadBindings();
const module={exports:{}};vm.runInNewContext(swc.transformSync(fs.readFileSync('lib/community-permissions.ts','utf8'),{filename:'policy.ts',jsc:{parser:{syntax:'typescript'},target:'es2022'},module:{type:'commonjs'}}).code,{module,exports:module.exports});
const {communityCan}=module.exports;let checks=0;
const now=Date.now();
for(const role of ['member','student','faculty','admin'])for(const verified of [false,true])for(const college of [null,'geck'])for(const restriction of ['none','mute','suspend']){
 const actor={id:'fixture',role,email_verified:verified,college_id:college,...(restriction==='mute'?{community_muted_until:new Date(now+60000).toISOString()}:restriction==='suspend'?{community_suspended_until:new Date(now+60000).toISOString()}: {})};
 for(const space of ['global','intercollege']){
 const allowed=verified&&restriction==='none'&&(space==='global'||role==='admin'||(['student','faculty'].includes(role)&&Boolean(college)));
 for(const action of ['post','reply','react','vote']){assert.equal(communityCan(actor,action,space,now),allowed,`${role}/${verified}/${college}/${restriction}/${space}/${action}`);checks++;}
 }
 assert.equal(communityCan(actor,'unknown','global',now),false);assert.equal(communityCan(actor,'post','unknown',now),false);
}
for(const space of ['global','intercollege','events','suggestions'])for(const action of ['post','reply','react','vote','submit-event','moderate']){assert.equal(communityCan(null,action,space),false);checks++;}
console.log(`PASS: ${checks} contribution permission cases; unknown actions/spaces denied.`);
