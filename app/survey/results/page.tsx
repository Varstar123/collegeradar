import Link from 'next/link';
import StudentRatings from '@/components/student-ratings';
import { getColleges } from '@/lib/colleges';
export const metadata={title:'Verified student ratings | CollegeRadar'};
export default async function ResultsPage({searchParams}:{searchParams:Promise<{college?:string}>}){
 const [{college},directory]=await Promise.all([searchParams,getColleges()]);
 const selected=directory.colleges.find(c=>c.id===college)||directory.colleges[0];
 return <main className="survey-page"><Link className="brand" href="/">CollegeRadar</Link><h1>College life, in students’ words.</h1><p>Only eligible current students can contribute. Everyone can explore.</p><form className="survey-results-filter"><label htmlFor="ratings-college">Choose a college</label><select name="college" id="ratings-college" defaultValue={selected?.id}>{directory.colleges.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select><button className="outline">View ratings</button></form>{selected && <><h2>{selected.name}</h2><StudentRatings collegeId={selected.id}/></>}</main>;
}
