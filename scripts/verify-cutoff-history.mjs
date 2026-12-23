import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),swc=require('next/dist/build/swc');await swc.loadBindings();
const read=file=>JSON.parse(fs.readFileSync(file,'utf8'));
const history=read('lib/college-cutoff-history.json'),directory=read('lib/cee-directory.json');
function load(file,imports){const module={exports:{}};vm.runInNewContext(swc.transformSync(fs.readFileSync(file,'utf8'),{filename:file,jsc:{parser:{syntax:'typescript'},target:'es2022'},module:{type:'commonjs'}}).code,{module,exports:module.exports,require:id=>Object.hasOwn(imports,id)?imports[id]:require(id)});return module.exports;}
const model=load('lib/college-cutoff-history.ts',{'./college-cutoff-history.json':history});
const rounds=load('lib/directory-cutoffs.ts',{'./college-cutoff-history':model,'./directory-round-cutoffs.json':read('lib/directory-round-cutoffs.json'),'./onboarding-cutoffs.json':read('lib/onboarding-cutoffs.json'),'./onboarding-catalogue.json':read('lib/onboarding-catalogue.json')});
assert.deepEqual(history.years,[2026,2025,2024]);
for(const round of history.rounds){
 assert.equal(round.rows.length,new Set(round.rows.map(row=>`${row.college}:${row.course}`)).size);
 assert(history.sources[round.source].sha256.match(/^[0-9a-f]{64}$/));
 for(const row of round.rows){
  assert(row.course>=0&&row.course<history.courses.length);assert(row.page>0);
  assert.deepEqual(Object.keys(row.ranks).sort(),history.categories.toSorted());
  for(const rank of [...Object.values(row.ranks),...Object.values(row.quotas)])assert(rank===null||Number.isInteger(rank)&&rank>0);
 }
}
for(const college of directory){
 const years=new Set(history.rounds.filter(round=>round.rows.some(row=>row.college===college.cee_code)).map(round=>round.year));
 assert(years.size>=2,`${college.id} needs at least two verified years`);
 const profile=model.collegeCutoffHistory(college.cee_code,college.name);
 assert(Object.keys(profile.branches).length>0);assert(profile.rounds.length>=4);
}
// Test the changed 2026 P1 header and preserve blank cells rather than filling
// from another year, phase, category or special quota.
let row=rounds.collegeRoundCutoffs(0,'BH',10000,2026).get('KKE');
assert.deepEqual(Array.from(row.rounds,r=>r.rank),[12238,19454,null,null]);
assert.equal(rounds.collegeRoundCutoffs(0,'SM',1,2024).get('KKE').rounds[0].rank,10662);
assert.equal(rounds.collegeRoundCutoffs(5,'SM',9000,2025).get('KKE').rounds[2].rank,10026);
assert.equal(rounds.collegeRoundCutoffs(5,'KU',1,2026).get('KKE').rounds[1].rank,null);
assert.equal(model.collegeCutoffHistory('CKC','Christ Knowledge City').rounds.some(r=>r.year===2026),false);
// Every old 2025 phase-two cell must survive the new source extraction.
const p2=history.rounds.find(r=>r.year===2025&&r.phase===2);
for(const old of read('lib/onboarding-cutoffs.json'))assert.deepEqual(p2.rows.find(r=>r.college===old.college&&r.course===old.course).ranks,old.ranks);
const provenance=read('docs/geck-2024-cutoff-provenance.json');
const branchIds={AE:0,CE:4,CH:6,CSD:5,EC:12,ME:19};
for(const [phase,record]of Object.entries(provenance.phases))for(const [branch,expected]of Object.entries(record.rows)){
 const row=history.rounds.find(r=>r.year===2024&&r.phase===Number(phase)).rows.find(r=>r.college==='KKE'&&r.course===branchIds[branch]);
 for(const [index,category]of provenance.columns.entries())assert.equal(({...row.ranks,...row.quotas})[category]??null,expected.ranks[index]);
}
console.log(`PASS: ${directory.length} directory colleges have at least two years; ${history.rounds.reduce((sum,r)=>sum+r.rows.length,0)} source-backed rows, named category columns, 2025 data parity, 2024 mirror parity and missing-rank isolation.`);
