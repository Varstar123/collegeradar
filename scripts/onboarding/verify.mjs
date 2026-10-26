import assert from 'node:assert/strict';
import fs from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import {createHash} from 'node:crypto';
const source=fs.readFileSync('lib/admission-journey.ts','utf8');
const {journeyPages,journeyPagePosition,nextJourneyStep,journeyPath,parseJourneyRank,matchingClosingRanks}=await import('data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(source)).toString('base64'));
const motionSource=fs.readFileSync('lib/admission-motion.ts','utf8');
const {journeyOrbitFrames,journeyDurationMs,journeyNavigationReducer,initialJourneyNavigation}=await import('data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(motionSource)).toString('base64'));
assert.equal(journeyDurationMs('640ms'),640);
assert.equal(journeyDurationMs('.64s'),640);
assert.equal(journeyDurationMs('0.64s'),640);
assert.equal(journeyDurationMs(' 1.2s '),1200);
assert.equal(journeyDurationMs('180ms'),180);
assert.equal(journeyDurationMs(''),640);
assert.equal(journeyDurationMs('invalid'),640);
const geometry={width:580,offsetFraction:.36,tilt:156,roll:4,depth:90};
const numbers=frame=>[...frame.transform.matchAll(/-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/g)].map(match=>Number(match[0])).slice(frame.transform.startsWith('translate3d')?1:0);
const near=(actual,expected)=>assert(Math.abs(actual-expected)<.000001,`${actual} != ${expected}`);
// Navigation unlocks as soon as card motion ends, with no content reveal phase.
// Old animation callbacks cannot finish a newer turn.
let nav=journeyNavigationReducer(initialJourneyNavigation,{type:'start',to:'admission',direction:1,reduced:false});
assert.equal(nav.phase,'moving');assert.equal(nav.step,'admission');
const sequence=nav.sequence;
assert.equal(journeyNavigationReducer(nav,{type:'start',to:'branch',direction:1,reduced:false}),nav);
assert.equal(journeyNavigationReducer(nav,{type:'motion-finished',sequence:sequence-1}),nav);
nav=journeyNavigationReducer(nav,{type:'motion-finished',sequence});
assert.equal(journeyNavigationReducer(nav,{type:'motion-finished',sequence}),nav);
assert.equal(nav.phase,'idle');
nav=journeyNavigationReducer(nav,{type:'start',to:'audience',direction:-1,reduced:false});
assert.equal(nav.direction,-1);assert.equal(nav.phase,'moving');assert(nav.sequence>sequence);
const cancelled=journeyNavigationReducer(nav,{type:'cancel'});
assert.equal(cancelled.phase,'idle');
assert.equal(journeyNavigationReducer(cancelled,{type:'motion-finished',sequence:nav.sequence}),cancelled);
const reset=journeyNavigationReducer(nav,{type:'reset'});
assert.equal(reset.step,'audience');assert.equal(reset.phase,'idle');assert(reset.sequence>nav.sequence);
const reduced=journeyNavigationReducer(initialJourneyNavigation,{type:'start',to:'admission',direction:1,reduced:true});
assert.equal(reduced.phase,'idle');assert.equal(reduced.step,'admission');
assert.equal(journeyNavigationReducer(nav,{type:'motion-finished',sequence:nav.sequence}).phase,'idle');
for(const side of ['left','right']){
 const incoming=journeyOrbitFrames(side,true,geometry);const outgoing=journeyOrbitFrames(side,false,geometry);
 const sign=side==='left'?-1:1;
 assert.equal(incoming.travel.length,33);assert.equal(incoming.spin.length,33);
 for(let index=0;index<33;index++){assert.notEqual(incoming.travel[index].zIndex,outgoing.travel[index].zIndex);assert.equal(incoming.travel[index].zIndex,index<16?'20':'30');assert.equal(outgoing.travel[index].zIndex,index<16?'30':'20');}
 const start=numbers(incoming.travel[0]);const finish=numbers(incoming.travel.at(-1));
 near(start[0],sign*geometry.width*geometry.offsetFraction);near(start[1],0);near(start[2],-90);
 finish.forEach(value=>near(value,0));
 const faceStart=numbers(incoming.spin[0]);const faceFinish=numbers(incoming.spin.at(-1));
 near(faceStart[0],-sign*156);near(faceStart[1],sign*4);near(faceStart[2],.88);
 near(faceFinish[0],0);near(faceFinish[1],0);near(faceFinish[2],1);
 // Halfway is a curved arc through depth, rather than a straight side shift.
 const middle=numbers(incoming.travel[16]);assert(middle[2]>-45&&middle[1]>0);
 // The leaning sheet stays front-facing during the middle of the fan sweep.
 assert(Math.abs(numbers(outgoing.spin[16])[0])<90);
 for(let index=0;index<33;index++)numbers(incoming.travel[index]).forEach((value,axis)=>near(value,numbers(outgoing.travel[32-index])[axis]));
}
for(const audience of ['plus_two','parent','btech','alumni'])assert.equal(nextJourneyStep('audience',audience),'admission');
for(const answer of ['yes','no'])assert.equal(nextJourneyStep('admission',answer),'branch');
assert.equal(nextJourneyStep('branch','yes'),'aptitude');assert.equal(nextJourneyStep('branch','no'),'course');assert.equal(nextJourneyStep('aptitude','no'),'course');assert.equal(nextJourneyStep('course','chosen'),'rank');assert.equal(nextJourneyStep('rank','entered'),'results');
assert(!journeyPath('no').includes('aptitude'));assert(journeyPath('yes').includes('aptitude'));
// The visible side sheets must be the real neighbours in the selected route.
for(const branch of ['', 'yes', 'no']){
 const path=journeyPath(branch);
 for(const [index,page] of path.entries()){
  const sheets=journeyPages.map(sheet=>({sheet,position:journeyPagePosition(sheet,page,branch)}));
  assert.deepEqual(sheets.filter(item=>item.position==='active').map(item=>item.sheet),[page]);
  assert.deepEqual(sheets.filter(item=>item.position==='previous').map(item=>item.sheet),index?[path[index-1]]:[]);
  assert.deepEqual(sheets.filter(item=>item.position==='next').map(item=>item.sheet),index<path.length-1?[path[index+1]]:[]);
 }
}
assert.equal(journeyPagePosition('course','rank','no'),'previous');
assert.equal(journeyPagePosition('results','rank','no'),'next');
assert.equal(journeyPagePosition('rank','results','no'),'previous');
assert.equal(journeyPagePosition('aptitude','branch','yes'),'next');
assert.equal(journeyPagePosition('aptitude','branch','no'),'after');
for(const value of ['','0','-1','2.5','1e4','NaN','1000001'])assert.equal(parseJourneyRank(value),null);
assert.equal(parseJourneyRank('12500'),12500);assert.equal(parseJourneyRank('1000000'),1000000);
const catalogue=JSON.parse(fs.readFileSync('lib/onboarding-catalogue.json','utf8'));const rows=JSON.parse(fs.readFileSync('lib/onboarding-cutoffs.json','utf8'));
assert.equal(rows.length,773);assert.equal(catalogue.courses.length,51);assert.equal(catalogue.colleges.length,139);
assert.equal(catalogue.sha256,createHash('sha256').update(fs.readFileSync('.openai/geck-research/cutoffs-2025-p2.pdf')).digest('hex'));
const definitions=JSON.parse(fs.readFileSync('lib/keam-categories.json','utf8'));
assert.deepEqual(catalogue.categories,definitions.categories.map(item=>item.code));
assert.equal(catalogue.categorySource,definitions.source);
assert.equal(definitions.categories.find(item=>item.code==='KN').name,'Kusavan and related communities');
assert.equal(definitions.categories.find(item=>item.code==='KU').name,'Kudumbi');
assert.equal(definitions.categories.find(item=>item.code==='EW').name,'Economically Weaker Sections (EWS)');
const known=JSON.parse(fs.readFileSync('lib/geck-cutoffs.json','utf8'));
for(const row of rows){assert(catalogue.courses[row.course]);assert(catalogue.colleges.some(c=>c.code===row.college));assert.deepEqual(Object.keys(row.ranks),catalogue.categories);assert(row.page>=1&&row.page<=48);for(const rank of Object.values(row.ranks))assert(rank===null||(Number.isInteger(rank)&&rank>0));}
for(const row of rows.filter(row=>row.college==='KKE'))assert(known.p2.some(old=>catalogue.categories.every(category=>old.ranks[category]===row.ranks[category])));
const course=catalogue.courses.indexOf('Civil Engineering');const geck=rows.find(row=>row.college==='KKE'&&row.course===course);assert.equal(geck.ranks.SM,15103);
assert(matchingClosingRanks(rows,course,'SM',15103).some(row=>row.college==='KKE'));
assert(!matchingClosingRanks(rows,course,'SM',15104).some(row=>row.college==='KKE'));
assert.equal(matchingClosingRanks(rows,course,'SM',null).length,rows.filter(row=>row.course===course).length);
// The same college must use different closing ranks for different courses.
const design=catalogue.courses.indexOf('Computer Science and Design');
assert(design>=0);
const designRow=rows.find(row=>row.college==='KKE'&&row.course===design);
assert.equal(designRow.ranks.SM,9520);assert.equal(designRow.page,7);
assert(matchingClosingRanks(rows,course,'SM',10000).some(row=>row.college==='KKE'));
assert(!matchingClosingRanks(rows,design,'SM',10000).some(row=>row.college==='KKE'));
assert(matchingClosingRanks(rows,design,'SM',9520).some(row=>row.college==='KKE'));
assert(!matchingClosingRanks(rows,design,'SM',9521).some(row=>row.college==='KKE'));
// Category changes must use that exact PDF column, with no State Merit fallback.
assert.deepEqual(designRow.ranks,{SM:9520,EZ:12463,MU:10352,LA:36312,DV:32850,VK:10026,BH:13859,BX:null,KN:null,KU:null,SC:40338,ST:60199,EW:23344});
assert(matchingClosingRanks(rows,design,'MU',10000).some(row=>row.college==='KKE'));
assert(!matchingClosingRanks(rows,design,'MU',10353).some(row=>row.college==='KKE'));
for(const category of ['KN','KU','BX'])assert(!matchingClosingRanks(rows,design,category,1).some(row=>row.college==='KKE'));
const instrumentation=catalogue.courses.indexOf('Applied Electronics & Instrumentation');
const cet=rows.find(row=>row.college==='TVE'&&row.course===instrumentation);
assert.equal(cet.ranks.KN,2637);assert.equal(cet.ranks.KU,30093);assert.equal(cet.ranks.EW,5988);
assert(!matchingClosingRanks(rows,instrumentation,'KN',5000).some(row=>row.college==='TVE'));
assert(matchingClosingRanks(rows,instrumentation,'KU',5000).some(row=>row.college==='TVE'));
assert(matchingClosingRanks(rows,instrumentation,'EW',5000).some(row=>row.college==='TVE'));
for(const invalid of ['EWS','OBC','GENERAL','bogus','constructor','toString'])assert.deepEqual(matchingClosingRanks(rows,design,invalid,1),[]);
// Insertion or display order must never change the selected category's rank.
const reordered=rows.map(row=>({...row,ranks:Object.fromEntries(Object.entries(row.ranks).reverse())}));
assert.deepEqual(matchingClosingRanks(reordered,design,'MU',10000).map(row=>row.college),matchingClosingRanks(rows,design,'MU',10000).map(row=>row.college));
for(let i=0;i<catalogue.courses.length;i++)for(const category of catalogue.categories){
 const matches=matchingClosingRanks(rows,i,category,10000);assert(matches.every(row=>row.course===i&&row.ranks[category]!==null&&10000<=row.ranks[category]));
 assert(matches.every((row,index)=>index===0||matches[index-1].ranks[category]<=row.ranks[category]));
}
console.log('Passed: immediate unlock after card motion, rapid-navigation lock, stale callback rejection, cancel/reset/reduced motion, deterministic card layering, curved card orbits, independent face rotation, reference-style lean, reversible motion, real previous/next sheets across all routes, all question branches, rank validation, course-specific same-college cutoffs, cutoff boundaries, every course/category filter, missing-rank exclusion, catalogue provenance, all 773 records / 10,049 category cells, KN/KU separation, EW/EWS mapping, invalid category rejection, order-independent category lookup, and six existing GECK reference records.');
