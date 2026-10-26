export type JourneyStep='audience'|'admission'|'branch'|'aptitude'|'course'|'rank'|'results';
export type JourneyAnswers={audience:string;admission:string;branch:string;course:number|null;rank:string;category:string};
export type ClosingRankRow={course:number;college:string;ranks:Record<string,number|null>;page:number};
export function nextJourneyStep(step:JourneyStep,answer:string):JourneyStep{
 if(step==='audience')return 'admission';
 if(step==='admission')return 'branch';
 if(step==='branch')return answer==='yes'?'aptitude':'course';
 if(step==='aptitude')return 'course';
 if(step==='course')return 'rank';
 return 'results';
}
export function journeyPath(branch:string):JourneyStep[]{return ['audience','admission','branch',...(branch==='yes'?['aptitude' as const]:[]),'course','rank','results'];}
export const journeyPages:JourneyStep[]=['audience','admission','branch','aptitude','course','rank','results'];
export function journeyPagePosition(page:JourneyStep,current:JourneyStep,branch:string):'active'|'previous'|'next'|'before'|'after'{
 const path=journeyPath(branch);const position=path.indexOf(page);const active=path.indexOf(current);
 if(position<0)return 'after';
 const distance=position-active;
 if(distance===0)return 'active';
 if(distance===-1)return 'previous';
 if(distance===1)return 'next';
 return distance<0?'before':'after';
}
export function parseJourneyRank(value:string):number|null{if(!/^\d+$/.test(value.trim()))return null;const rank=Number(value);return Number.isInteger(rank)&&rank>=1&&rank<=1000000?rank:null;}
export function matchingClosingRanks(rows:ClosingRankRow[],course:number,category:string,rank:number|null){
 return rows.filter(row=>row.course===course&&Object.hasOwn(row.ranks,category)&&(rank===null||(typeof row.ranks[category]==='number'&&rank<=row.ranks[category]!))).sort((a,b)=>(a.ranks[category]??Infinity)-(b.ranks[category]??Infinity)||a.college.localeCompare(b.college));
}
