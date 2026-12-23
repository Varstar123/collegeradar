import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
const root='.local/campus-photo-research';
const colleges=JSON.parse(await fs.readFile('lib/cee-directory.json','utf8'));
const rows=[];
const selections=JSON.parse(await fs.readFile('.local/photo-selections.json','utf8'));
for(const college of colleges){try{const row=JSON.parse(await fs.readFile(path.join(root,college.id,'candidates.json'),'utf8'));if(process.argv.includes('--remaining')&&selections[row.id])continue;rows.push(row);}catch{}}
for(let start=0;start<rows.length;start+=10){const batch=rows.slice(start,start+10),tiles=[];let y=0;
 for(const row of batch){tiles.push({input:Buffer.from(`<svg width="1500" height="32"><rect width="1500" height="32" fill="white"/><text x="8" y="23" font-size="19">${row.id} — ${row.name.replaceAll('&','&amp;').replaceAll('<','&lt;')}${row.images.length?'':' — NO CANDIDATES'}</text></svg>`),top:y,left:0});y+=32;
  const offset=process.argv.includes('--remaining')?Math.max(0,row.images.length-6):0;
  for(let i=offset;i<Math.min(offset+6,row.images.length);i++){tiles.push({input:await sharp(path.join(root,row.id,row.images[i].file)).resize(250,160,{fit:'contain',background:'#ddd'}).composite([{input:Buffer.from(`<svg width="250" height="24"><rect width="38" height="24" fill="white"/><text x="5" y="19" font-size="19">${i}</text></svg>`),top:0,left:0}]).toBuffer(),top:y,left:(i-offset)*250});}y+=160;
 }
 await sharp({create:{width:1500,height:y,channels:3,background:'#ddd'}}).composite(tiles).jpeg({quality:88}).toFile(path.join(root,`${process.argv.includes('--remaining')?'remaining':'review'}-${String(start/10).padStart(2,'0')}.jpg`));
}
console.log(`${rows.length} researched, ${rows.filter(row=>row.images.length).length} with candidates; ${Math.ceil(rows.length/10)} review sheets`);
console.log(rows.filter(row=>!row.images.length).map(row=>`${row.id}: ${row.website} (${row.error??'no suitable size'})`).join('\n'));
