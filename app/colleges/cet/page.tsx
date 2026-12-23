import {accountQuery} from '@/lib/neon/database';
import {localTestingAllowed} from '@/lib/auth/testing';
import {readLocalAdminState} from '@/lib/local-admin-store';
import {getAccount} from '@/lib/auth/server';
import StudentRatings from '@/components/student-ratings';
import Profile from '@/components/profile';
import CollegeReviews from '@/components/college-reviews';
import {CetAdmissions,CetFees,CetPlacements,CetRecruiters,CetSources} from '@/components/cet-research';
import {cetIdentity} from '@/lib/cet-profile';
import {reviewerKind} from '@/lib/college-reviews';
import {loadCollegeReviews,loadOwnCollegeReview} from '../review-actions';
export const metadata={title:'College of Engineering Trivandrum | CollegeRadar'};
export default async function Page(){
 const account=await getAccount();
 const [initial,own,localDetails]=await Promise.all([loadCollegeReviews(0,'cet'),loadOwnCollegeReview('cet'),localTestingAllowed().then(async allowed=>{if(allowed)return (await readLocalAdminState()).colleges.cet;if(!process.env.DATABASE_URL)return undefined;const {rows}=await accountQuery('SELECT id,name,district,type,url,btech_course_count,overview,address,contact_email,published FROM public.colleges WHERE id=$1 AND published=true',['cet'],null);return rows[0];})]);
 return <Profile college={cetIdentity} researchDetails={{admissions:<CetAdmissions/>,fees:<CetFees/>,placements:<CetPlacements/>,recruiters:<CetRecruiters/>,sources:<CetSources/>}} localDetails={localDetails} signedIn={Boolean(account)} studentRatings={<StudentRatings collegeId="cet" compact/>} writtenReviews={<CollegeReviews collegeId="cet" collegeName={cetIdentity.name} initial={initial} own={own} signedIn={Boolean(account)} kind={reviewerKind(account,'cet')}/>}/>;
}
