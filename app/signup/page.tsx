import { redirect } from 'next/navigation';
export const metadata = { title: 'Create account | CollegeRadar' };
export default function Signup() { redirect('/?auth=signup'); }
