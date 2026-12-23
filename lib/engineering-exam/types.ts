export const examVersion='engineering-v1';
export const reasoningSeconds=36*60;
export const domainLabels={numerical:'Numerical reasoning',logical:'Logical reasoning',spatial:'Spatial reasoning',mechanical:'Mechanical reasoning',systems:'Systems & data'} as const;
export type Domain=keyof typeof domainLabels;
export type Area='computing'|'electronics'|'mechanical'|'civil'|'process';
export type PublicQuestion={id:string;kind:'reasoning'|'interest';domain?:Domain;area?:Area;prompt:string;options:string[];diagram?:'east-arrow'|'point-grid'|'cube-net'|'path-grid'};
export type Attempt={id:string;version:string;revision:number;phase:'reasoning'|'interests'|'submitted';startedAt:number;deadline:number;submittedAt:number|null;order:string[];optionOrder:Record<string,number[]>;answers:Record<string,number>;marked:string[];visited:string[];current:string;tab:string;events:{tabAway:number;fullscreenExit:number};recentStarts:number[];claimedBy:string|null};
export type QuestionState='not-visited'|'unanswered'|'answered'|'review'|'answered-review';
export function questionState(attempt:Pick<Attempt,'answers'|'marked'|'visited'>,id:string):QuestionState{
 const answered=Number.isInteger(attempt.answers[id]);const marked=attempt.marked.includes(id);
 return answered?(marked?'answered-review':'answered'):marked?'review':attempt.visited.includes(id)?'unanswered':'not-visited';
}
export const stateLabels:Record<QuestionState,string>={'not-visited':'Not visited',unanswered:'Not answered',answered:'Answered',review:'Marked for review','answered-review':'Answered and marked for review'};
export type ExamReport={reasoning:{domain:Domain;correct:number;attempted:number;total:number}[];totalCorrect:number;totalAttempted:number;interests:{area:Area;name:string;score:number;maximum:number;courses:string[]}[];review:{id:string;prompt:string;chosen:string|null;correct:string;explanation:string}[];events:Attempt['events'];duration:number};
export type ExamSnapshot={serverNow:number;remainingMs:number;attempt:Omit<Attempt,'optionOrder'|'tab'|'recentStarts'|'claimedBy'>|null;questions:PublicQuestion[];locked:boolean;report?:ExamReport;requiresLogin?:boolean};
