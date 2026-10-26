'use client';
import { useActionState } from 'react';
import { verifyEnrollment } from '@/app/auth/actions';
import type { Account } from '@/lib/auth/roles';
export default function EnrollmentForm({account}:{account:Account}){
 const [state,action,pending]=useActionState(verifyEnrollment,{});
 return <form action={action} className="role-form"><input type="hidden" name="id" value={account.id}/><strong>Current enrollment: {account.display_name}</strong><p>Verify current enrollment with the college before enabling survey access. Set an expiry no later than the verified enrollment end date, within one year. Leave blank to revoke.</p><label>Verified until<input type="date" name="verified_until" defaultValue={account.student_verified_until?.slice(0,10)||''}/></label><button className="outline" disabled={pending}>{pending?'Saving…':'Save enrollment verification'}</button>{state.error && <p role="alert">{state.error}</p>}{state.message && <p role="status">{state.message}</p>}</form>;
}
