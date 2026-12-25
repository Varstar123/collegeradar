import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createRequire} from 'node:module';

const require=createRequire(import.meta.url),swc=require('next/dist/build/swc');
await swc.loadBindings();
const effects=[],cleanups=[];
const window=new EventTarget(),document=new EventTarget();
window.location={search:''};
document.hidden=false;
let reads=0,renderedMessages=[],poll;
const current={id:'new',created_at:'2026-10-30T10:00:01Z',author_id:'someone-else',body:'New message'};
const cached={...current,id:'old',created_at:'2026-10-30T10:00:00Z',body:'Cached history'};
function compile(file,resolve,extra={}){
 const module={exports:{}};
 const code=swc.transformSync(fs.readFileSync(file,'utf8'),{filename:file,jsc:{parser:{syntax:'typescript',tsx:file.endsWith('.tsx')},target:'es2022',transform:{react:{runtime:'automatic'}}},module:{type:'commonjs'}}).code;
 vm.runInNewContext(code,{module,exports:module.exports,require:resolve,window,document,URLSearchParams,setTimeout,clearTimeout,setInterval:fn=>{poll=fn;return 1;},clearInterval:()=>{poll=null;},...extra});
 return module.exports;
}
const cache=compile('components/community-message-cache.ts',()=>({readMessages:async()=>{reads++;return {messages:[cached,current]};}}),{fetch:async()=>({ok:true,json:async()=>({key:'anonymous',rooms:{global:{messages:[cached]}}})})});
await cache.preloadMessages();
assert.equal(cache.cachedMessages('anonymous','global').messages.length,1);
let stateIndex=0;
const react={
 useState:value=>{stateIndex++;return [typeof value==='function'?value():value,next=>{if(Array.isArray(next)&&next.some(row=>row?.body&&row?.id))renderedMessages=next;}];},
 useRef:current=>({current}),useCallback:callback=>callback,
 useEffect:effect=>effects.push(effect),useLayoutEffect:()=>{},
};
const {default:Chat}=compile('components/community-chat.tsx',name=>{
 if(name==='react')return react;
 if(name==='react/jsx-runtime')return {jsx:()=>null,jsxs:()=>null};
 if(name==='./community-message-cache')return cache;
 if(name==='@/lib/community-cache-key')return {communityCacheKey:()=> 'anonymous'};
 if(name==='./use-chat-sound')return {useChatSound:()=>({enabled:true,toggle:()=>{},play:()=>{}})};
 if(name==='@/lib/community-permissions')return {communityCan:()=>false};
 if(name==='./use-community-activity')return {markCommunityRead:()=>{}};
 return {};
});
Chat({account:null,space:'global',canPost:false,query:'',clearSearch:()=>{}});
for(const effect of effects){const cleanup=effect();if(cleanup)cleanups.push(cleanup);}
const settle=()=>new Promise(resolve=>setImmediate(resolve));
await settle();
assert.equal(reads,1,'Opening a room must read the server even with a warm cache');
assert.equal(renderedMessages.at(-1).id,'new','Fresh incoming message must reach the rendered feed');
for(const event of ['focus','cr-chat-refresh','cr-community-live']){
 window.dispatchEvent(new Event(event));await settle();
}
assert.equal(reads,4,'Focus, active-room clicks and live updates must refresh');
document.hidden=true;document.dispatchEvent(new Event('visibilitychange'));await settle();
assert.equal(reads,4,'Hiding a tab must not trigger an extra read');
document.hidden=false;document.dispatchEvent(new Event('visibilitychange'));await settle();
assert.equal(reads,5,'Returning to a tab must refresh immediately');
poll();await settle();assert.equal(reads,6,'Polling remains available without realtime');
for(const cleanup of cleanups)cleanup();
window.dispatchEvent(new Event('focus'));window.dispatchEvent(new Event('cr-chat-refresh'));await settle();
assert.equal(reads,6,'Unmount must remove listeners');assert.equal(poll,null);
console.log('PASS chat lifecycle: warm-cache opening, fresh feed, focus, active-room click, live event, visibility return, polling and listener cleanup.');
