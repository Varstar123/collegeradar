import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import { testAccount } from './testing';
import type { Account } from './roles';

export async function authClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  const store = await cookies();
  return createServerClient(url, key, { cookies: {
    getAll: () => store.getAll(),
    setAll(values) { try { values.forEach(({ name, value, options }) => store.set(name, value, options)); } catch { /* Proxy refreshes cookies for server components. */ } },
  } });
}

export const getAccount = cache(async (): Promise<Account | null> => {
  const preview=await testAccount();
  if(preview)return preview;
  const client = await authClient();
  if (!client) return null;
  const { data: { user } } = await client.auth.getUser();
  if (!user) return null;
  const { data, error } = await client.from('profiles').select('id, display_name, role, college_id, account_kind, requested_college, student_verified_until').eq('id', user.id).single();
  if (error) throw new Error('Your account profile could not be loaded. Please try again or contact support.');
  return { ...data, email_verified: Boolean(user.email_confirmed_at) } as Account;
});

export async function requireAccount() {
  const account = await getAccount();
  if (!account) redirect('/login');
  return account;
}


export async function postLoginDestination() {
 const account=await getAccount();
 if(!account || (account.role !== 'student' && account.account_kind !== 'student')) return '/community';
 if(account.test_mode)return '/survey';
 const client=await authClient();
 const {data,error}=await client!.from('college_surveys').select('updated_at').eq('student_id',account.id).maybeSingle();
 if(error || !data || Date.parse(data.updated_at)<Date.now()-365*24*60*60*1000) return '/survey';
 return '/community';
}
