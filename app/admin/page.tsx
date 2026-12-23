import Link from 'next/link';
import { redirect } from 'next/navigation';
import { authClient, requireAccount } from '@/lib/auth/server';
import EnrollmentForm from '@/components/enrollment-form';
import RoleForm from '@/components/role-form';
import type { Account } from '@/lib/auth/roles';

export const metadata = { title: 'User roles | CollegeRadar' };
export default async function AdminPage() {
  const account = await requireAccount();
  if (account.role !== 'admin') return <main className="account-main"><h1>Administrator access required</h1><p>Your account does not have permission to manage user roles.</p><Link href="/account">Back to your account</Link></main>;
  if(account.test_mode)redirect('/?profile=admin-colleges');
  const client = await authClient();
  const [profiles, colleges] = await Promise.all([
    client!.from('profiles').select('id, display_name, role, college_id, student_verified_until').order('created_at', { ascending: false }).limit(100),
    client!.from('colleges').select('id, name').order('name'),
  ]);
  if (profiles.error || colleges.error) throw new Error('Unable to load user roles. Please try again.');
  return <><header><Link className="brand" href="/">CollegeRadar</Link><Link href="/account">Your account</Link></header><main className="account-main"><h1>User roles</h1><p>Verify college membership before assigning student or faculty access. Showing the latest 100 accounts. Your own role must be changed by another administrator.</p>{(profiles.data as Account[]).filter(user => user.id !== account.id).map(user => <div key={user.id}><RoleForm account={user} colleges={colleges.data || []} />{user.role === 'student' && <EnrollmentForm account={user} />}</div>)}</main></>;
}
