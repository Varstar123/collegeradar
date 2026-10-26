import { cookies } from 'next/headers';
import colleges from '@/lib/colleges.json';
import Link from 'next/link';
import { authClient, requireAccount } from '@/lib/auth/server';
import StudentSurvey from '@/components/student-survey';
export const metadata={title:'Your college experience | CollegeRadar'};
export default async function SurveyPage(){
 const account=await requireAccount();const client=await authClient();
 if(account.test_mode && account.role==='student'){
  let ratings={};try{ratings=JSON.parse((await cookies()).get('cr_test_survey')?.value || '{}').ratings || {};}catch{}
  const college=colleges.find(c=>c.id===account.college_id)?.name || 'Test college';
  return <main className="survey-page"><Link className="brand" href="/">CollegeRadar</Link><h1>Try your college survey</h1><p>Testing mode ? {college}. No verification required. Ratings stay in this browser and never enter real student averages.</p><StudentSurvey college={college} initial={ratings}/></main>;
 }
 const eligible=account.role==='student' && account.email_verified && account.college_id && account.student_verified_until && Date.parse(account.student_verified_until)>Date.now();
 if(!eligible)return <main className="survey-page"><h1>Student voices, verified.</h1><p>College ratings are open only to verified current students of that college. Your college membership and current enrollment need to be checked before you can submit.</p><p>College email confirms mailbox access; current enrollment is reviewed separately. Faculty, alumni, parents and guests can read the results.</p><Link className="button" href="/community">Continue to community</Link> <Link href="/survey/results">Read student ratings</Link></main>;
 const [college,response]=await Promise.all([client!.from('colleges').select('name').eq('id',account.college_id).single(),client!.from('college_surveys').select('ratings').eq('student_id',account.id).maybeSingle()]);
 if(college.error || response.error)throw new Error('Your survey could not be loaded. Please try again.');
 return <main className="survey-page"><Link className="brand" href="/">CollegeRadar</Link><h1>What’s your college really like?</h1><p>{college.data.name} · Verified current student</p><p>One response per student. You can return to edit or withdraw it. Taking the survey is optional.</p><StudentSurvey college={college.data.name} initial={response.data?.ratings || {}}/></main>;
}
