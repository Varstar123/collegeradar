import {accountQuery} from '@/lib/neon/database';
import {localTestingAllowed} from '@/lib/auth/testing';
import {readLocalAdminState} from '@/lib/local-admin-store';
import { getAccount } from '@/lib/auth/server';
import StudentRatings from '@/components/student-ratings';
import Profile from '@/components/profile';
import CollegeReviews from '@/components/college-reviews';
import {CollegeAdmissions,CollegeFees,CollegePlacements,CollegeRecruiters,CollegeSources} from '@/components/college-research';
import {reviewerKind} from '@/lib/college-reviews';
import {loadCollegeReviews,loadOwnCollegeReview} from './review-actions';
export const metadata = { title: 'GEC Kozhikode | CollegeRadar' };
export default async function Page() {
 const account=await getAccount();
 const [initial,own,localDetails]=await Promise.all([loadCollegeReviews(),loadOwnCollegeReview(),localTestingAllowed().then(async allowed=>{if(allowed)return (await readLocalAdminState()).colleges.geck;if(!process.env.DATABASE_URL)return undefined;const {rows}=await accountQuery('SELECT id,name,district,type,url,btech_course_count,overview,address,contact_email,published FROM public.colleges WHERE id=$1 AND published=true',['geck'],null);return rows[0];})]);
 return <Profile researchDetails={{admissions:<CollegeAdmissions/>,fees:<CollegeFees/>,placements:<CollegePlacements/>,recruiters:<CollegeRecruiters/>,sources:<CollegeSources/>}} localDetails={localDetails} signedIn={Boolean(account)} studentRatings={<StudentRatings collegeId="geck" compact/>} writtenReviews={<CollegeReviews initial={initial} own={own} signedIn={Boolean(account)} kind={reviewerKind(account,'geck')}/>}/>;
}
