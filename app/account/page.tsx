import Link from 'next/link';
import { requireAccount } from '@/lib/auth/server';
import { signOut } from '@/app/auth/actions';
import EmailRecognition from '@/components/email-recognition';

export const metadata = { title: 'Your account | CollegeRadar' };
export default async function AccountPage() {
  const account = await requireAccount();
  const identity=account.email_identity;
  return <><header><Link className="brand" href="/">CollegeRadar</Link><form action={signOut}><button className="outline">Log out</button></form></header><main className="account-main"><h1>Hello, {account.display_name}.</h1>{identity && <EmailRecognition identity={identity} verified={account.email_verified}/>}<p>Email verification: <strong>{account.email_verified?'Verified':'Pending'}</strong></p><p>Your role: <strong>{account.test_mode ? `${account.account_kind} (testing)` : account.role}</strong></p><p>{account.college_id ? `College: ${account.college_id}` : 'You can join global conversations. Student and faculty college access requires verification by an administrator.'}</p><div className="account-links"><Link className="outline" href="/survey/results">Read student ratings</Link>{account.role === 'student' && <Link className="outline" href="/survey">My college survey</Link>}<Link className="button" href="/community">Open community</Link><Link className="outline" href="/">Explore colleges</Link>{account.role === 'admin' && <Link className="outline" href="/admin">Manage user roles</Link>}</div></main></>;
}
