import { cookies } from 'next/headers';
import { testAccount } from '@/lib/auth/testing';
import Link from 'next/link';
import { createPublicDatabaseClient } from '@/lib/neon/public';
import { surveyCategories, type SurveySummary } from '@/lib/survey';
export default async function StudentRatings({collegeId}:{collegeId:string}) {
 const test=await testAccount();
 if(test){
  let sample:{college?:string;ratings?:Record<string,number>}={};
  try{sample=JSON.parse((await cookies()).get('cr_test_survey')?.value || '{}');}catch{}
  return <div className="student-ratings"><p>Testing mode ? Browser-only sample ratings. These are not verified student results.</p>{sample.college===collegeId && sample.ratings?<div className="student-rating-grid">{surveyCategories.map(c=><article key={c.id}><h3>{c.label}</h3><strong>{sample.ratings?.[c.id] ? `${sample.ratings[c.id]} / 10` : 'Not rated'}</strong></article>)}</div>:<p>No test ratings for this college yet.</p>}<Link href="/survey">Try the college survey</Link></div>;
 }
 const client=createPublicDatabaseClient();
 const result=client?await client.rpc('college_survey_summary',{target_college:collegeId}):null;
 const summary=(result?.data || []) as SurveySummary;
 return <div className="student-ratings"><p>Ratings from verified current students, on a 1–10 scale. Only responses from the last 12 months with active enrollment verification are included. Each category has its own response count; unanswered categories are excluded. These are student opinions, not an institutional audit.</p>
 {!client ? <p>Student ratings are being set up. No ratings are published yet.</p> : result?.error ? <p role="status">Student ratings could not be loaded. Please try again later.</p> : !summary.length ? <p>No verified student ratings yet. Scores will appear after eligible students respond.</p> : <div className="student-rating-grid">{surveyCategories.map(category=>{const row=summary.find(item=>item.category===category.id);return <article key={category.id}><h3>{category.label}</h3>{row ? <><strong>{Number(row.average).toFixed(1)}<small> / 10</small></strong><meter min={1} max={10} value={Number(row.average)} aria-label={`${category.label}: ${row.average} out of 10`}/><p>{row.responses} {Number(row.responses)===1?'response':'responses'}{Number(row.responses)<5?' · Limited feedback':''}</p><small>Latest response: {new Date(row.latest_response).toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata'})}</small></> : <p>No ratings yet</p>}</article>;})}</div>}
 <Link className="outline" href="/survey">Rate your college or edit your ratings</Link></div>;
}
