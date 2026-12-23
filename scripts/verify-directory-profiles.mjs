import assert from 'node:assert/strict';
import fs from 'node:fs';

// Read-only smoke test against a running production build; no fixture writes.
const origin=process.argv[2]??'http://localhost:3101';
const colleges=JSON.parse(fs.readFileSync('lib/cee-directory.json','utf8'));
const researched=['lib/first-ten-college-research.json','lib/next-ten-college-research.json','lib/next-three-college-research.json','lib/fourth-batch-college-research.json','lib/fifth-batch-college-research.json','lib/sixth-batch-college-research.json','lib/seventh-batch-college-research.json','lib/eighth-batch-college-research.json','lib/ninth-batch-college-research.json','lib/tenth-batch-college-research.json','lib/eleventh-batch-college-research.json','lib/final-batch-college-research.json'].flatMap(file=>JSON.parse(fs.readFileSync(file,'utf8')));
const escape=value=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#x27;');
let completed=0;
const queue=[...colleges];
await Promise.all(Array.from({length:4},async()=>{
 while(queue.length){
  const college=queue.shift();
  const response=await fetch(`${origin}/colleges/${encodeURIComponent(college.id)}`,{signal:AbortSignal.timeout(60000)});
  assert.equal(response.status,200,college.id);
  const html=await response.text();
  assert(html.includes(`<h1>${escape(college.name)}</h1>`),`${college.id}: college heading`);
  for(const id of ['admissions','fees','placements','recruiters','student-ratings','written-reviews','verification'])assert(html.includes(`id="${id}"`),`${college.id}: ${id}`);
  if(!['geck','cet'].includes(college.id)){
   const research=researched.find(item=>item.id===college.id);
   if(research){
    assert(html.includes(`College sources reviewed ${research.reviewedOn}`),college.id);
    assert(html.includes(research.website),`${college.id}: official website`);
    assert(html.includes('College-published programmes'),`${college.id}: researched sections`);
    for(const photo of research.photos){assert(html.includes(escape(photo.credit)),`${college.id}: photo credit`);assert(html.includes(photo.license),`${college.id}: licence`);}
   }else{
    assert(html.includes('Detailed college research is in progress'),college.id);
    assert(html.includes('Directory reference'),college.id);
   }
   assert(!html.includes('Official college photographs'),`${college.id}: no borrowed photographs`);
   assert(!html.includes('College unavailable.'),`${college.id}: reviews accept directory college`);
   assert(html.includes(`CEE code ${college.cee_code}`),`${college.id}: scoped cutoff code`);
  }
  completed++;
  if(completed%35===0)console.log(`Checked ${completed}/${colleges.length} college pages.`);
 }
}));
const missing=await fetch(`${origin}/colleges/not-a-real-college`);
const html=await missing.text();
assert(missing.status===404||html.includes('NEXT_HTTP_ERROR_FALLBACK;404'),'Unknown college must use Next.js notFound (including streamed responses).');
assert(!html.includes('id="admissions"'),'Unknown college must not receive a profile.');
console.log(`PASS ${completed} college pages: headings, seven sections, scoped cutoffs, truthful research gaps, review availability and unknown-ID handling.`);
