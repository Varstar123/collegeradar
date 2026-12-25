import 'server-only';
import { neonAuth } from '@/lib/neon/auth';
import { synchronizeIdentity } from '@/lib/neon/identity';
import { databaseClient } from '@/lib/neon/database';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import {cookies} from 'next/headers';
import { testAccount } from './testing';
import type { Account } from './roles';
import {classifyEmail} from '@/lib/email-identity';

export async function authClient() {
  if (!process.env.NEON_AUTH_BASE_URL || !process.env.DATABASE_URL) return null;
  await connection();
  const hasSession=(await cookies()).getAll().some(cookie=>Boolean(cookie.value)&&['neon-auth.session_token','__Secure-neon-auth.session_token'].includes(cookie.name));
  const {data: session, error} = hasSession?await neonAuth.getSession():{data:null,error:null};
  if (error) throw new Error('Your account session could not be verified. Please try again.');
  let user = session?.user ? await synchronizeIdentity(session.user) : null;
  const database = () => databaseClient(user?.id ?? null);
  return {
    from: (table: string) => database().from(table),
    rpc: (name: string, args?: Record<string, unknown>) => database().rpc(name,args),
    auth: {
      getUser: async () => ({data:{user}}),
      async signUp(input: {email: string; password: string; options: {data: Record<string, unknown>}}) {
        const result = await neonAuth.signUp.email({email: input.email,password: input.password,name: String(input.options.data.display_name), callbackURL:'/auth/callback'});
        if(result.data?.user) user = await synchronizeIdentity(result.data.user,input.options.data);
        if(result.data?.user && !result.data.user.emailVerified)await neonAuth.signOut();
        return {data:{session:result.data?.token && result.data.user.emailVerified ? result.data : null},error:result.error};
      },
      async signInWithPassword(input: {email: string;password: string}) {
        const result=await neonAuth.signIn.email(input);
        if(result.data?.user)user=await synchronizeIdentity(result.data.user);
        return result;
      },
      signOut: () => neonAuth.signOut(),
      async signInWithOAuth(input: {provider: 'google';options: {redirectTo:string}}) {
        return neonAuth.signIn.social({provider:input.provider,callbackURL:input.options.redirectTo,disableRedirect:true});
      },
    },
  };
}

export const getAccount = cache(async (): Promise<Account | null> => {
  const preview=await testAccount();
  if(preview)return preview;
  const client = await authClient();
  if (!client) return null;
  const { data: { user } } = await client.auth.getUser();
  if (!user) return null;
  if(user.email_confirmed_at){const result=await client.rpc('verify_student_membership');if(result.error)throw new Error('College membership could not be checked. Please try again.');}
  const expired=await client.rpc('community_clear_expired_restrictions');
  if(expired.error)throw new Error('Community access could not be refreshed. Please try again.');
  const { data, error } = await client.from('profiles').select('id, display_name, role, college_id, account_kind, requested_college, student_verified_until, community_muted_until, community_suspended_until, community_access_version').eq('id', user.id).single();
  if (error) throw new Error('Your account profile could not be loaded. Please try again or contact support.');
  const identity=classifyEmail(user.email);
  return { ...data, email_verified: Boolean(user.email_confirmed_at),email_identity:identity,college_email_verified:identity.kind==='college' && Boolean(user.email_confirmed_at) } as Account;
});

export async function requireAccount() {
  const account = await getAccount();
  if (!account) redirect('/login');
  return account;
}


export async function postLoginDestination() {
 return '/community';
}
