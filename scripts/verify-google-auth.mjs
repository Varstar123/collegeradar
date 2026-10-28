import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
const {encodeReply}=createRequire(import.meta.url)('next/dist/compiled/react-server-dom-turbopack/client.node');
const origin=process.env.NEON_TEST_APP_URL||'http://localhost:3001';
const manifest=JSON.parse(await readFile('.next/server/server-reference-manifest.json','utf8'));
const [actionId]=Object.entries(manifest.node).find(([,entry])=>entry.exportedName==='authenticateWithGoogle');
for(const mode of ['login','signup']){
 const form=new FormData();form.set('mode',mode);form.set('return_intent','assessment-results');
 if(mode==='signup'){form.set('name','Temporary OAuth check');form.set('account_kind','parent');}
 const body=await encodeReply([{},form]);
 const result=await fetch(`${origin}/community`,{method:'POST',redirect:'manual',headers:{origin,'next-action':actionId,...(typeof body==='string'?{'content-type':'text/plain;charset=UTF-8'}:{})},body});
 const location=result.headers.get('x-action-redirect')||result.headers.get('location');
 assert.ok(location,`${mode} must start OAuth`);
 const init=new URL(location.split(';')[0]);
 assert.equal(init.protocol,'https:');assert.match(init.hostname,/\.neonauth\./);
 const cookies=result.headers.getSetCookie().map(cookie=>cookie.split('=')[0]);
 assert.ok(cookies.includes('__Secure-neon-auth.session_challenge'));
 assert.ok(cookies.includes('auth_return_intent'));
 if(mode==='signup')assert.ok(cookies.includes('community_onboarding'));
 const upstream=await fetch(init,{redirect:'manual'});
 const googleLocation=upstream.headers.get('location');
 assert.ok(googleLocation,`Managed ${mode} init must redirect to Google (HTTP ${upstream.status})`);
 const google=new URL(googleLocation);
 assert.equal(google.hostname,'accounts.google.com');
 const scopes=google.searchParams.get('scope')||'';
 for(const scope of ['openid','email','profile'])assert.ok(scopes.includes(scope));
 assert.ok(google.searchParams.get('state'));
 console.log(`PASS Google ${mode}: app action → managed Neon OAuth → accounts.google.com; challenge cookie, return intent, and basic identity scopes present.`);
}
const unauthenticated=await fetch(`${origin}/auth/callback`,{redirect:'manual'});
assert.ok([303,307].includes(unauthenticated.status));
assert.ok(unauthenticated.headers.get('location')?.includes('/login'));
const proxy=await readFile('proxy.ts','utf8');assert.ok(proxy.includes("'/auth/callback'"));
console.log('PASS callback: Neon session exchange middleware covers /auth/callback; callback without a valid session returns to login.');
console.log('Google account consent and successful user login still require an interactive Google account. No test account was created.');
// React Flight's test encoder retains a MessagePort after cleanup.
process.exit(0);
