import { getAccount } from '@/lib/auth/server';
import StudentRatings from '@/components/student-ratings';
import Profile from '@/components/profile';
export const metadata = { title: 'GEC Kozhikode | CollegeRadar' };
export default async function Page() { const account = await getAccount(); return <Profile signedIn={Boolean(account)} studentRatings={<StudentRatings collegeId="geck" />} />; }
