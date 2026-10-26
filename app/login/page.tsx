import { redirect } from 'next/navigation';
export const metadata = { title: 'Log in | CollegeRadar' };
export default function Login() { redirect('/?auth=login'); }
