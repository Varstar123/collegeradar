import raw from './college-cutoff-history.json';
type HistoryRow={college:string;course:number;ranks:Record<string,number|null>;quotas:Record<string,number>;page:number;pages?:Record<string,number>};
const history=raw as unknown as {years:number[];categories:string[];courses:string[];sources:{year:number;phase:number;url:string;mirror:string|null;mirrorHost:string|null}[];rounds:{year:number;phase:number;source:number;rows:HistoryRow[]}[]};
import type {CollegeCutoffData} from './college-profile-types';

export const cutoffYears=history.years;
export const cutoffCourses=history.courses;
export const cutoffCategories=history.categories;

/** Every row keeps its own published year/phase/category and PDF page. */
export function collegeCutoffHistory(collegeCode:string,collegeName:string):CollegeCutoffData{
 const records=history.rounds.map(round=>({...round,rows:round.rows.filter(row=>row.college===collegeCode)}));
 const courses=[...new Set(records.flatMap(round=>round.rows.map(row=>row.course)))].sort((a,b)=>a-b);
 return {
  collegeCode,collegeName,
  branches:Object.fromEntries(courses.map(course=>[String(course),history.courses[course]])),
  rounds:records.filter(round=>round.rows.length).map(round=>{
   const source=history.sources[round.source];
   const columns=[...history.categories,'FW','SD','PD'];
   return {year:round.year,phase:round.phase,source:source.mirror??source.url,sourceLabel:source.mirrorHost?`Government published / CEE ${round.year} Phase ${round.phase} PDF · ${source.mirrorHost} mirror`:undefined,
    columns,rows:Object.fromEntries(round.rows.map(row=>[String(row.course),columns.map(category=>{
     const ranks:Record<string,number|null>={...row.ranks,...row.quotas};return ranks[category]??null;
    })]))};
  }),
 };
}

/** Indexed by the same course IDs as the onboarding catalogue (new IDs append). */
export function publishedCutoffRounds(year:number){
 return history.rounds.filter(round=>round.year===year).map(round=>{
  const source=history.sources[round.source];
  return {id:`phase${round.phase}` as 'phase1'|'phase2',label:`Phase ${round.phase}`,rows:round.rows,source:source.mirror??source.url,derived:false};
 });
}
