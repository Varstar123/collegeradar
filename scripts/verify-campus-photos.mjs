import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
const colleges=JSON.parse(await fs.readFile('lib/cee-directory.json','utf8'));
const manifest=JSON.parse(await fs.readFile('lib/college-photos.json','utf8'));
const seen=new Map();let count=0,bytes=0,largestThumbnail=0;
assert.equal(Object.keys(manifest).length,colleges.length,'Every college needs a gallery');
for(const college of colleges){
 const photos=manifest[college.id];assert(photos?.length,`${college.id}: missing photographs`);
 for(const photo of photos){
  assert(photo.caption&&photo.title,`${college.id}: missing description`);
  assert(/^https?:\/\//.test(photo.source),`${college.id}: missing source attribution`);
  assert(photo.src.startsWith('/assets/'),`${college.id}: use a bundled image`);
  const file=path.resolve('public',`.${photo.src}`);assert(file.startsWith(path.resolve('public')+path.sep));
  const data=await fs.readFile(file),metadata=await sharp(data).metadata();assert(metadata.width>=300&&metadata.height>=200,`${college.id}: insufficient image dimensions`);
  const normalized=await sharp(data).resize(32,24,{fit:'fill'}).removeAlpha().raw().toBuffer();
  const hash=createHash('sha256').update(normalized).digest('hex');
  assert(!seen.has(hash)||seen.get(hash)===college.id,`${college.id}: photograph shared with ${seen.get(hash)}`);seen.set(hash,college.id);
  if(photo.thumbnail){const thumbnail=await fs.readFile(path.join('public',photo.thumbnail));const info=await sharp(thumbnail).metadata();assert(info.width<=640,`${college.id}: oversized thumbnail`);assert(thumbnail.length<150000,`${college.id}: thumbnail exceeds 150 KB`);largestThumbnail=Math.max(largestThumbnail,thumbnail.length);}
  if(photo.license)assert(photo.credit&&photo.licenseUrl,`${college.id}: incomplete licence credit`);
  bytes+=data.length;count++;
 }
}
console.log(`PASS ${colleges.length} colleges, ${count} sourced photographs; all assets decode; no photographs reused across different colleges; thumbnail limit 640px / 150 KB (largest ${Math.round(largestThumbnail/1024)} KB); gallery files ${(bytes/1024/1024).toFixed(1)} MB.`);
