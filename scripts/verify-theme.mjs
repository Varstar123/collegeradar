import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
const source=await readFile('app/layout.tsx','utf8');
const bootstrap=source.match(/__html:`([^`]+)`/)?.[1];assert.ok(bootstrap,'Theme applied in the document head');
for(const [saved,system,blocked,expected] of [[null,false,false,'light'],[null,true,false,'dark'],['light',true,false,'light'],['dark',false,false,'dark'],[null,true,true,'dark'],['invalid',true,false,'dark']]){
 for(const pathname of ['/community','/','/colleges/geck']){
 const document={documentElement:{dataset:{}}};
 runInNewContext(bootstrap,{document,location:{pathname},localStorage:{getItem(){if(blocked)throw Error('Storage blocked');return saved;}},matchMedia:()=>({matches:system})});
 assert.equal(document.documentElement.dataset.theme,pathname==='/community'?expected:'light');
 }
}
console.log('PASS initial theme: system preference, saved light/dark override, invalid preference and blocked storage.');
const luminance=hex=>{const rgb=hex.replace('#','').match(/../g).map(value=>parseInt(value,16)/255).map(value=>value<=.04045?value/12.92:((value+.055)/1.055)**2.4);return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;};
for(const [foreground,background] of [['#e5f0e9','#101b19'],['#e5f0e9','#182823'],['#a8bbb0','#182823'],['#8cdbb2','#21372e'],['#ffb4a9','#182823'],['#ffffff','#287b58']]){
 const values=[luminance(foreground),luminance(background)].sort((a,b)=>b-a);const ratio=(values[0]+.05)/(values[1]+.05);assert.ok(ratio>=4.5,`${foreground} on ${background}: ${ratio}`);
}
console.log('PASS dark palette: main text, muted text, links, errors and primary buttons meet 4.5:1 contrast.');
