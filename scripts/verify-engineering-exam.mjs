import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import crypto from 'node:crypto';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),swc=require('next/dist/build/swc');await swc.loadBindings();
const loaded=new Map();
function load(file){
 if(loaded.has(file))return loaded.get(file);
 const code=swc.transformSync(fs.readFileSync(file,'utf8'),{filename:file,jsc:{parser:{syntax:'typescript'},target:'es2022'},module:{type:'commonjs'}}).code;
 const module={exports:{}};
 vm.runInNewContext(code,{module,exports:module.exports,crypto,require:(id)=>id==='server-only'?{}:id==='node:crypto'?crypto:load(id.startsWith('@/')?`${id.slice(2)}.ts`:`lib/engineering-exam/${id.replace('./','')}.ts`)});
 loaded.set(file,module.exports);return module.exports;
}
const {bank,reasoningBank,interestBank,publicQuestions,report}=load('lib/engineering-exam/bank.ts');
const {transition,expire,snapshot,results}=load('lib/engineering-exam/engine.ts');
const {questionState}=load('lib/engineering-exam/types.ts');
assert.equal(bank.length,50);assert.equal(new Set(bank.map(q=>q.id)).size,50);
for(const q of bank){assert.equal(q.options.length,4);assert.equal(new Set(q.options).size,4);if(q.kind==='reasoning'){assert(Number.isInteger(q.correct)&&q.correct>=0&&q.correct<4);assert(q.explanation.length>20);}}
for(const domain of ['numerical','logical','spatial','mechanical','systems'])assert.equal(reasoningBank.filter(q=>q.domain===domain).length,6);
for(const area of ['computing','electronics','mechanical','civil','process'])assert.equal(interestBank.filter(q=>q.area===area).length,4);
let time=1000000;const tab='test-tab-123456789';
const act=(a,action,fields={})=>transition(a,{action,tab,revision:a?.revision,...fields},time);
let a=act(null,'start');assert.equal(a.deadline,time+2160000);const deadline=a.deadline;
assert.equal(questionState(a,a.current),'unanswered');
const first=a.current,second=a.order[1];a=act(a,'save',{question:first,answer:2,marked:true,next:second});assert.equal(questionState(a,first),'answered-review');
assert.equal(questionState(a,second),'unanswered');assert.equal(questionState(a,a.order[2]),'not-visited');
assert.throws(()=>act(a,'save',{revision:0,question:second,answer:1,marked:false}),/Progress changed/);
assert.throws(()=>act(a,'save',{question:second,answer:4,marked:false}),/Invalid answer/);
assert.throws(()=>act(a,'save',{question:second,answer:1,marked:false,next:interestBank[0].id}),/locked/);
assert(!Object.hasOwn(a.answers,second));
a=act(a,'save',{question:first,answer:null,marked:true});assert.equal(questionState(a,first),'review');
a=act(a,'save',{question:first,answer:1,marked:false});assert.equal(questionState(a,first),'answered');
const safe=JSON.stringify(snapshot(a,time,tab));for(const key of ['optionOrder','correct','explanation','recentStarts','claimedBy'])assert(!safe.includes(`"${key}"`));
assert.equal(publicQuestions(a).length,50);for(const q of publicQuestions(a)){const privateQ=bank.find(item=>item.id===q.id);for(let i=0;i<4;i++)assert.equal(q.options[i],privateQ.options[a.optionOrder[q.id][i]]);}
assert.throws(()=>act(a,'sync',{tab:'another-tab-1234567'}),/another tab/);
a=act(a,'takeover',{tab:'another-tab-1234567'});assert.throws(()=>act(a,'visit',{question:first}),/another tab/);a=act(a,'takeover');assert.equal(a.deadline,deadline);
time=deadline;expire(a,time);assert.equal(a.phase,'interests');assert.equal(a.deadline,deadline);
assert.throws(()=>act(a,'save',{question:first,answer:1,marked:false}),/Invalid answer/);
assert.throws(()=>act(a,'finish'),/all 20/);
for(const q of interestBank)a=act(a,'save',{question:q.id,answer:3,marked:false});
a=act(a,'finish');assert.equal(a.phase,'submitted');assert.equal(act(a,'finish').submittedAt,time);
assert.equal(results(a,null,false).requiresLogin,true);assert.equal(results(a,'account-a',true).report.interests[0].score,12);
assert.throws(()=>results(a,'account-b',true),/belong/);
assert.throws(()=>act(a,'save',{question:first,answer:1,marked:false}),/already been submitted/);
// Exercise every shuffled answer position against the private scorer.
for(let run=0;run<40;run++){
 const attempt=act(null,'start');for(const q of reasoningBank)attempt.answers[q.id]=attempt.optionOrder[q.id].indexOf(q.correct);
 const graded=report(attempt);assert.equal(graded.totalCorrect,30);assert.equal(graded.totalAttempted,30);assert(graded.review.every(item=>item.chosen===item.correct));
 for(const q of reasoningBank)attempt.answers[q.id]=(attempt.answers[q.id]+1)%4;assert.equal(report(attempt).totalCorrect,0);
}
a=act(a,'start');a.phase='submitted';a=act(a,'start');a.phase='submitted';assert.throws(()=>act(a,'start'),/three attempts/);
console.log('PASS engineering exam: 50 balanced original items; 40 randomized scoring runs; safe public projection; save/clear/review states; stale revision and wrong-tab rejection; immutable server deadline; late-answer locking; complete-interest validation; idempotent submission; authenticated report ownership; retake limit.');
