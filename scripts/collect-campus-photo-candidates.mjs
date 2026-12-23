// Research aid only: candidates are never published without visual review.
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
const root='.local/campus-photo-research';
await fs.mkdir(root,{recursive:true});
const files=(await fs.readdir('lib')).filter(name=>/college-research\.json$/.test(name));
const research=(await Promise.all(files.map(name=>fs.readFile(`lib/${name}`,'utf8').then(JSON.parse)))).flat();
const directory=JSON.parse(await fs.readFile('lib/cee-directory.json','utf8'));
const colleges=directory.map(college=>({...college,...research.find(row=>row.id===college.id),website:research.find(row=>row.id===college.id)?.website??(college.id==='geck'?'https://www.geckkd.ac.in/':'https://www.cet.ac.in/')}));
const overrides=JSON.parse(await fs.readFile('.local/photo-source-overrides.json','utf8').catch(()=>'{}'));
for(const college of colleges)if(overrides[college.id])college.website=overrides[college.id];
const decode=s=>s.replaceAll('&amp;','&').replaceAll('&#038;','&').replaceAll('&quot;','"');
async function request(url){const response=await fetch(url,{signal:AbortSignal.timeout(22000),headers:{'User-Agent':'CollegeRadar campus photo research; source attribution retained'}});if(!response.ok)throw Error(`HTTP ${response.status}`);return response;}
function candidates(html,page){
 const found=[];
 const add=(raw,context,bonus=0)=>{try{let url=new URL(decode(raw.trim()),page).href;if(url.includes('/_next/image?')){const nested=new URL(url).searchParams.get('url');if(nested)url=new URL(nested,page).href;}if(!/^https?:/.test(url)||/\.(svg|gif|ico|css|js|pdf)(\?|$)/i.test(url)||/logo|favicon|icon|recruit|award|poster|flyer/i.test(url))return;const alt=context.match(/alt=["']([^"']*)/i)?.[1]??'';const text=decode(`${url} ${alt}`).toLowerCase();let score=bonus;
 if(/campus|aerial|building|college.view|college-view|collegeimage|infrastructure/.test(text))score+=100;
 if(/banner|slider|slide|carousel|mainimage|home.?page|about.?us/.test(text))score+=35;
 if(/avatar|faculty|principal|chairman|director|profile|recruit|placement|rank|result|admission|popup|pop-up|poster|flyer|notice|news|event|naac|nba|accredit|adver|whatsapp|brochure|watsapp|congrat|graduation/.test(text))score-=100;
 if(/\.webp|\.jpe?g/.test(url))score+=8;
 found.push({url,context:context.slice(0,220),score,page});}catch{}};
 for(const tag of html.matchAll(/<(?:img|meta|source)\b[^>]*>/gi)){
  const attrs=Object.fromEntries([...tag[0].matchAll(/([\w:-]+)\s*=\s*["']([^"']*)["']/g)].map(match=>[match[1].toLowerCase(),match[2]]));
  if(attrs.property==='og:image'||attrs.name==='twitter:image')add(attrs.content??'',tag[0],25);
  for(const key of ['data-src','src','data-lazy-src','data-original','data-bg','data-background'])if(attrs[key])add(attrs[key],tag[0]);
  for(const key of ['srcset','data-srcset'])if(attrs[key])for(const item of attrs[key].split(','))add(item.trim().split(/\s+/)[0],tag[0]);
 }
 for(const match of html.matchAll(/url\(\s*["']?([^\s'"\)]+)["']?\s*\)/gi))add(match[1],html.slice(Math.max(0,match.index-120),match.index+120),10);
 for(const match of html.matchAll(/["']([^"'<>]+\.(?:jpe?g|png|webp)(?:\?[^"'<>]*)?)["']/gi))add(match[1].replaceAll('\\/','/'),'',0);
 return [...new Map(found.sort((a,b)=>a.score-b.score).map(item=>[item.url,item])).values()].sort((a,b)=>b.score-a.score);
}
const filter=process.argv[2];let completed=0;
const selections=JSON.parse(await fs.readFile('.local/photo-selections.json','utf8').catch(()=>'{}'));
const queue=[];for(const row of colleges){if(filter==='--overrides'){if(overrides[row.id]&&!selections[row.id]&&!row.photos?.length)queue.push(row);}else if(filter==='--deeper'){if(!selections[row.id]&&!row.photos?.length&&!['geck','cet'].includes(row.id))queue.push(row);}else if(filter==='--retry'){try{const data=JSON.parse(await fs.readFile(path.join(root,row.id,'candidates.json'),'utf8'));if(!data.images.length)queue.push(row);}catch{queue.push(row);}}else if(!filter||row.id===filter)queue.push(row);}
await Promise.all(Array.from({length:8},async()=>{while(queue.length){const college=queue.shift();const folder=path.join(root,college.id);await fs.mkdir(folder,{recursive:true});try{
 const result=await request(college.website);const html=await result.text();await fs.writeFile(path.join(folder,'home.html'),html);
 let choices=candidates(html,result.url);
 const links=[...html.matchAll(/href\s*=\s*["']([^"']+)["']/gi)].map(match=>{try{return new URL(decode(match[1]),result.url).href;}catch{return '';}}).filter(url=>{try{return new URL(url).host===new URL(result.url).host&&/about|campus|infrastructure|gallery/i.test(url)&&!/#|\.(pdf|jpe?g|png)/i.test(url);}catch{return false;}});
 for(const url of [...new Set(links)].sort((a,b)=>Number(/campus|infrastructure|about\/?$|about-us\/?$/.test(b))-Number(/campus|infrastructure|about\/?$|about-us\/?$/.test(a))).slice(0,filter==='--deeper'?5:3)){try{const page=await request(url);choices.push(...candidates(await page.text(),page.url));}catch{}}
 if(choices.length<8){const resources=[...html.matchAll(/(?:src|href)\s*=\s*["']([^"']+\.(?:js|css)(?:\?[^"']*)?)["']/gi)].map(match=>new URL(decode(match[1]),result.url).href).filter(url=>!(/jquery|bootstrap|font|analytics|gtag|swiper|slick/i.test(url)));for(const url of resources.slice(0,5)){try{const asset=await request(url);choices.push(...candidates(await asset.text(),asset.url).map(row=>({...row,page:result.url})));}catch{}}}
 choices=[...new Map(choices.sort((a,b)=>b.score-a.score).map(item=>[item.url,item])).values()].sort((a,b)=>b.score-a.score);
 const images=filter==='--deeper'?JSON.parse(await fs.readFile(path.join(folder,'candidates.json'),'utf8').catch(()=>'{}')).images??[]:[];
 const oldCount=images.length;
 for(const candidate of choices.slice(0,70)){if(images.length>=oldCount+6)break;if(images.some(image=>image.url===candidate.url))continue;try{const response=await request(candidate.url);const data=Buffer.from(await response.arrayBuffer());if(data.length>18000000)continue;const info=await sharp(data).metadata();if(!info.width||!info.height||info.width<500||info.height<220||info.width/info.height>5||info.width/info.height<0.8)continue;const name=`candidate-${images.length}.webp`;await sharp(data).rotate().resize({width:1440,withoutEnlargement:true}).webp({quality:85}).toFile(path.join(folder,name));images.push({...candidate,file:name,width:info.width,height:info.height});}catch{}}
 await fs.writeFile(path.join(folder,'candidates.json'),JSON.stringify({id:college.id,name:college.name,website:college.website,images,checkedOn:new Date().toISOString()},null,2));
 console.log(`${++completed}/${colleges.length} ${college.id}: ${images.length} candidates`);
}catch(error){await fs.writeFile(path.join(folder,'candidates.json'),JSON.stringify({id:college.id,name:college.name,website:college.website,images:[],error:error.message},null,2));console.log(`${++completed}/${colleges.length} ${college.id}: ${error.message}`);}}}));
// Contact sheets preserve candidate numbers and college identity for hand selection.
const rows=[];for(const college of colleges){try{const data=JSON.parse(await fs.readFile(path.join(root,college.id,'candidates.json'),'utf8'));if(data.images.length)rows.push(data);}catch{}}
for(let start=0;start<rows.length;start+=10){const batch=rows.slice(start,start+10),tiles=[];let y=0;
 for(const row of batch){const label=Buffer.from(`<svg width="1200" height="30"><rect width="1200" height="30" fill="white"/><text x="8" y="21" font-size="17">${row.id} — ${row.name.replaceAll('&','&amp;').replaceAll('<','&lt;')}</text></svg>`);tiles.push({input:label,top:y,left:0});y+=30;
  for(let i=0;i<Math.min(6,row.images.length);i++){const image=await sharp(path.join(root,row.id,row.images[i].file)).resize(200,125,{fit:'contain',background:'#ddd'}).composite([{input:Buffer.from(`<svg width="200" height="22"><rect width="28" height="22" fill="white"/><text x="5" y="17" font-size="17">${i}</text></svg>`),top:0,left:0}]).toBuffer();tiles.push({input:image,top:y,left:i*200});}y+=125;
 }
 await sharp({create:{width:1200,height:y,channels:3,background:'#eee'}}).composite(tiles).jpeg({quality:85}).toFile(path.join(root,`sheet-${String(start/10).padStart(2,'0')}.jpg`));
}
