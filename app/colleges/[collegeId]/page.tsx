import {notFound} from 'next/navigation';
import {findDirectoryCollege} from '@/lib/directory-profile';
import {getAccount} from '@/lib/auth/server';
import {reviewerKind} from '@/lib/college-reviews';
import Profile from '@/components/profile';
import StudentRatings from '@/components/student-ratings';
import CollegeReviews from '@/components/college-reviews';
import {DirectoryAdmissions,DirectoryResearchGap,DirectorySources} from '@/components/directory-college-research';
import {loadCollegeReviews,loadOwnCollegeReview} from '../review-actions';
import {collegeResearch} from '@/lib/researched-colleges';
import {ResearchedAdmissions,ResearchedSection,ResearchedSources} from '@/components/researched-college-details';
import directorySeed from '@/lib/cee-directory.json';

type Props={params:Promise<{collegeId:string}>};
export async function generateMetadata({params}:Props){
 const college=await findDirectoryCollege((await params).collegeId);
 return {title:college?`${college.name} | CollegeRadar`:'College not found | CollegeRadar'};
}
export default async function Page({params}:Props){
 const college=await findDirectoryCollege((await params).collegeId);
 if(!college)notFound();
 const research=collegeResearch(college.id);
 // Keep a deliberately edited directory URL; replace only the original reference.
 const website=research&&college.url===directorySeed.find(item=>item.id===college.id)?.url?research.website:college.url;
 const [account,initial,own]=await Promise.all([getAccount(),loadCollegeReviews(0,college.id),loadOwnCollegeReview(college.id)]);
 return <Profile college={{id:college.id,name:college.name,address:research?.address||college.address||`${college.district}, Kerala · Exact campus address awaiting verification`,website,websiteLabel:research?undefined:'Directory reference',typeLabel:`${college.type} college`,photos:research?.photos??[],reviewedOn:research?.reviewedOn}}
  localDetails={{...college,url:website,btech_course_count:college.btech_course_count??null,overview:college.overview||research?.overview||'',address:college.address||research?.address||'',contact_email:college.contact_email??'',published:true}} signedIn={Boolean(account)}
  researchDetails={research?{admissions:<ResearchedAdmissions college={college} research={research}/>,fees:<ResearchedSection research={research} section="fees"/>,placements:<ResearchedSection research={research} section="placements"/>,recruiters:<ResearchedSection research={research} section="recruiters"/>,sources:<ResearchedSources research={research}/>}:{admissions:<DirectoryAdmissions college={college}/>,fees:<DirectoryResearchGap section="fees"/>,placements:<DirectoryResearchGap section="placements"/>,recruiters:<DirectoryResearchGap section="recruiters"/>,sources:<DirectorySources college={college}/>}}
  studentRatings={<StudentRatings collegeId={college.id} compact/>}
  writtenReviews={<CollegeReviews collegeId={college.id} collegeName={college.name} initial={initial} own={own} signedIn={Boolean(account)} kind={reviewerKind(account,college.id)}/>}/>;
}
