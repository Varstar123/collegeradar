import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {renderToStaticMarkup} from 'react-dom/server';
import React from 'react';
const require=createRequire(import.meta.url),swc=require('next/dist/build/swc');await swc.loadBindings();
function load(file,imports={}){
 const module={exports:{}};
 vm.runInNewContext(swc.transformSync(fs.readFileSync(file,'utf8'),{filename:file,jsc:{parser:{syntax:'typescript',tsx:file.endsWith('.tsx')},target:'es2022',transform:{react:{runtime:'automatic'}}},module:{type:'commonjs'}}).code,{module,exports:module.exports,URL,require:name=>name in imports?imports[name]:require(name)});
 return module.exports;
}
const data=load('lib/geck-admissions.ts');
// Regression checks for the real CEE column-order difference (BH, LA, DV, VK).
assert.equal(data.closingRank(2026,1,'AE','BH'),12238);
assert.equal(data.closingRank(2026,1,'AE','LA'),39051);
assert.equal(data.closingRank(2026,2,'AE','BH'),19454);
assert.equal(data.closingRank(2026,2,'EC','SM'),4538);
assert.equal(data.closingRank(2025,1,'EC','SM'),4847);
assert.equal(data.closingRank(2025,2,'ME','PD'),27833);
assert.equal(data.closingRank(2026,2,'EL','MU'),8070);
assert.equal(data.closingRank(2026,2,'EL','SM'),null);
assert.equal(data.closingRank(2026,1,'EL','SM'),null);
assert.equal(data.closingRank(2024,2,'EC','SM'),5044);
assert.equal(data.closingRank(2026,3,'EC','SM'),null);
assert.equal(data.closingRank(2024,2,'AE','BH'),21728);
assert.equal(data.closingRank(2024,2,'EC','SC'),38027);
assert.equal(data.closingRank(2024,1,'EC','SM'),4270);
assert.equal(data.closingRank(2024,1,'ME','SM'),10977);
assert.equal(data.closingRank(2024,2,'CE','SM'),13207);
assert.equal(data.closingRank(2024,2,'CE','BH'),20053);
// Cross-check every imported category against the preserved mirror transcription.
const provenance=JSON.parse(fs.readFileSync('docs/geck-2024-cutoff-provenance.json','utf8'));
for(const [phase,record]of Object.entries(provenance.phases))for(const [branch,row]of Object.entries(record.rows)){
 for(const [index,category]of provenance.columns.entries())assert.equal(data.closingRank(2024,Number(phase),branch,category),row.ranks[index]);
}
assert.equal(data.closingRank(2024,'spot','EC','SM'),null);
for(const round of data.cutoffRounds){
 assert.equal(new Set(round.columns).size,round.columns.length);
 for(const ranks of Object.values(round.rows)){assert.equal(ranks.length,round.columns.length);for(const value of ranks)assert(value===null||Number.isInteger(value)&&value>0);}
 assert.match(round.source,/^https:\/\/www\.cee\.kerala\.gov\.in\/keam202[456]\/list\/lastrank\//);
}
const profile=load('lib/geck-profile.ts'),css=new Proxy({},{get:(_,key)=>String(key)});
const navigation=load('lib/college-navigation.ts');
assert.equal(navigation.currentCollegeSection([0,500,900],80),'admissions');
assert.equal(navigation.currentCollegeSection([-600,-100,300],80),'fees');
assert.equal(navigation.currentCollegeSection([0,500,900],80,true),'verification');
// Native anchor destinations: 65px section margin + 25px page padding.
const desktopOffset=navigation.collegeSectionOffset(56,25,65);
assert.equal(navigation.currentCollegeSection([-700,90,600],[desktopOffset,desktopOffset,desktopOffset]),'fees');
const mobileOffset=navigation.collegeSectionOffset(48,25,55);
assert.equal(navigation.currentCollegeSection([-900,-300,80],[mobileOffset,mobileOffset,mobileOffset]),'placements');
assert.equal(navigation.currentCollegeSection([-700,desktopOffset+4,600],desktopOffset),'admissions');
const imports={'@/lib/college-navigation':navigation,'@/lib/geck-admissions':data,'@/lib/geck-profile':profile,'./college-profile.module.css':css};
const headingModule=load('components/college-section-heading.tsx',imports);
imports['./college-section-heading']={...headingModule,__esModule:true};
const historyModel=load('lib/college-cutoff-history.ts',{'./college-cutoff-history.json':JSON.parse(fs.readFileSync('lib/college-cutoff-history.json','utf8'))});
imports['@/lib/college-cutoff-history']=historyModel;
const Cutoffs=load('components/college-cutoffs.tsx',imports).default;
const research=load('components/college-research.tsx',{...imports,'./college-cutoffs':{default:Cutoffs,__esModule:true}});
const Profile=load('components/profile.tsx',{...imports,'next/link':{default:({children,...props})=>React.createElement('a',props,children),__esModule:true},'next/image':{default:props=>React.createElement('img',props),__esModule:true},'./account-panel':{AccountTrigger:()=>null},'./use-shortlist':{useShortlist:()=>({saved:[],toggle:()=>{},status:''})}}).default;
const html=renderToStaticMarkup(React.createElement(Profile,{signedIn:false,studentRatings:'Survey ratings',writtenReviews:'Written reviews',researchDetails:{admissions:React.createElement(research.CollegeAdmissions),fees:React.createElement(research.CollegeFees),placements:React.createElement(research.CollegePlacements),recruiters:React.createElement(research.CollegeRecruiters),sources:React.createElement(research.CollegeSources)}}));
const ordered=['admissions','fees','placements','recruiters','student-ratings','written-reviews','verification'];
assert.deepEqual([...html.matchAll(/<nav[^>]*aria-label="College sections"[^>]*>(.*?)<\/nav>/gs)][0][1].match(/href="#[^"]+"/g),ordered.map(id=>`href="#${id}"`));
for(let index=0;index<ordered.length;index++){assert(html.includes(`id="${ordered[index]}"`));if(index)assert(html.indexOf(`id="${ordered[index-1]}"`)<html.indexOf(`id="${ordered[index]}"`));}
for(const id of ['cutoffs','courses','accreditation'])assert(html.includes(`id="${id}"`));
assert(!html.includes('shiksha.com'));assert(html.includes('aria-current="location"'));assert(html.includes('College published'));assert(html.includes('Government published'));
assert(!html.includes('Core versus IT'));assert(!html.includes('id="other-costs"'));assert(html.includes('34,600'));
assert(html.includes('8,650'));assert(!html.includes('37,210'));assert.equal(data.geckAnnualFee,8650);assert(html.includes('data-tone="olive"'));assert(html.includes('data-tone="teal"'));assert(html.includes('data-tone="purple"'));assert(html.includes('data-tone="orange"'));
const reviews=load('lib/college-reviews.ts');
const reviewRows=Array.from({length:26},(_,index)=>({author_kind:index<23?'student':'alumni'}));
const counts=reviews.countCollegeReviews(reviewRows);assert.equal(counts.total,26);assert.equal(counts.students,23);assert.equal(counts.alumni,3);
assert.equal(reviews.countCollegeReviews([]).total,0);
assert(html.includes('Data not found'));assert(html.includes('4,538'));assert(html.includes('4,25,000'));assert(!/JEE|JoSAA/.test(html));
for(const recruiter of profile.geckRecruiters)assert(fs.existsSync(`public${recruiter.logo}`),`Missing recruiter logo: ${recruiter.name}`);
console.log('PASS KEAM round/category mapping, missing values, all research sections rendered, NIRF figures and recruiter logo files. No database changes.');
