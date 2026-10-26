'use client';
import { useActionState } from 'react';
import { assignRole } from '@/app/auth/actions';
import { roles, type Account } from '@/lib/auth/roles';

export default function RoleForm({ account, colleges }: { account: Account; colleges: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState(assignRole, {});
  return <form action={action} className="role-form"><strong>{account.display_name}</strong><small>{account.id}</small><input type="hidden" name="id" value={account.id} /><label>Role<select name="role" defaultValue={account.role}>{roles.map(role => <option key={role}>{role}</option>)}</select></label><label>College<select name="college_id" defaultValue={account.college_id || ''}><option value="">No college</option>{colleges.map(college => <option key={college.id} value={college.id}>{college.name}</option>)}</select></label><button className="outline" disabled={pending}>{pending ? 'Saving…' : 'Save role'}</button>{state.error && <p role="alert" className="auth-error">{state.error}</p>}{state.message && <p role="status">{state.message}</p>}</form>;
}
