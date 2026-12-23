import 'server-only';
import {bank,createAttempt,publicQuestions,report} from './bank';
import type {Attempt,ExamSnapshot} from './types';

export class ExamError extends Error {constructor(message:string,public status=400){super(message);}}
export type Action={action:string;tab:string;revision?:number;question?:string;answer?:number|null;marked?:boolean;next?:string;event?:string};
export function expire(attempt:Attempt,now:number){
 if(attempt.phase==='reasoning'&&now>=attempt.deadline){attempt.phase='interests';attempt.current=attempt.order.find(id=>id.startsWith('i-'))!;attempt.visited.push(attempt.current);attempt.revision++;}
}
export function snapshot(attempt:Attempt|null,now:number,tab:string):ExamSnapshot{
 if(!attempt)return {serverNow:now,remainingMs:0,attempt:null,questions:[],locked:false};
 const {optionOrder:_,tab:__,recentStarts:___,claimedBy:____,...safe}=attempt;
 return {serverNow:now,remainingMs:Math.max(0,attempt.deadline-now),attempt:safe,questions:publicQuestions(attempt),locked:attempt.tab!==tab};
}
export function transition(previous:Attempt|null,input:Action,now:number):Attempt{
 if(!/^[\w-]{16,80}$/.test(input.tab))throw new ExamError('Refresh the exam page to establish this tab.');
 if(input.action==='start'){
  if(previous&&previous.phase!=='submitted')return previous;
  const starts=(previous?.recentStarts??[]).filter(time=>time>now-3600000);
  if(starts.length>=3)throw new ExamError('You have started three attempts this hour. Please try again later.',429);
  return createAttempt(now,input.tab,starts);
 }
 if(!previous)throw new ExamError('Start an attempt first.',404);
 const a=previous;expire(a,now);
 if(input.action==='takeover'){a.tab=input.tab;a.revision++;return a;}
 if(a.tab!==input.tab)throw new ExamError('This attempt is open in another tab. Choose “Continue in this tab” to take over.',423);
 if(input.action==='sync'||input.action==='results')return a;
 if(input.action==='event'){
  if(a.phase!=='submitted'){
   if(input.event==='tabAway')a.events.tabAway=Math.min(999,a.events.tabAway+1);
   if(input.event==='fullscreenExit')a.events.fullscreenExit=Math.min(999,a.events.fullscreenExit+1);
  }return a;
 }
 if(input.action==='finish'&&a.phase==='submitted')return a;
 if(a.phase==='submitted')throw new ExamError('This attempt has already been submitted.',409);
 if(input.revision!==a.revision)throw new ExamError('Progress changed or the reasoning timer ended. Review the refreshed question before saving.',409);
 const active=bank.filter(q=>q.kind===(a.phase==='reasoning'?'reasoning':'interest')).map(q=>q.id);
 const valid=(id:unknown):id is string=>typeof id==='string'&&active.includes(id);
 if(input.action==='save'){
  if(!valid(input.question)||!(input.answer===null||(Number.isInteger(input.answer)&&input.answer!>=0&&input.answer!<4))||typeof input.marked!=='boolean')throw new ExamError('Invalid answer.');
  if(input.next!==undefined&&!valid(input.next))throw new ExamError('That question is in a locked section.');
  if(input.answer===null)delete a.answers[input.question];else a.answers[input.question]=input.answer!;
  a.marked=a.marked.filter(id=>id!==input.question);if(input.marked)a.marked.push(input.question);
  a.current=input.next??input.question;
 }else if(input.action==='visit'){
  if(!valid(input.question))throw new ExamError('That question is in a locked section.');a.current=input.question;
 }else if(input.action==='advance'){
  if(a.phase!=='reasoning')throw new ExamError('The reasoning section is already locked.',409);
  a.phase='interests';a.current=a.order.find(id=>id.startsWith('i-'))!;
 }else if(input.action==='finish'){
  if(a.phase!=='interests')throw new ExamError('Complete the reasoning section first.');
  if(active.some(id=>!Number.isInteger(a.answers[id])))throw new ExamError('Answer all 20 project-interest questions before submitting.');
  a.phase='submitted';a.submittedAt=now;
 }else throw new ExamError('Unknown exam action.');
 if(!a.visited.includes(a.current))a.visited.push(a.current);a.revision++;return a;
}
export function results(attempt:Attempt,accountId:string|null,verified:boolean){
 if(attempt.phase!=='submitted')throw new ExamError('Submit the attempt before viewing results.',409);
 if(!accountId||!verified)return {requiresLogin:true};
 if(attempt.claimedBy&&attempt.claimedBy!==accountId)throw new ExamError('These results belong to the account that first opened them.',403);
 attempt.claimedBy=accountId;return {report:report(attempt)};
}
