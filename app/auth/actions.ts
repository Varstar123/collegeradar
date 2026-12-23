'use server';

import { headers, cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { authClient, requireAccount, postLoginDestination } from '@/lib/auth/server';
import { testingEnabled, startCredentialTestAccount } from '@/lib/auth/testing';
import { isRole } from '@/lib/auth/roles';
import { neonAuth } from '@/lib/neon/auth';

export type AuthState = { error?: string; message?: string; success?: boolean; redirectTo?: string; verificationRequired?:boolean; email?:string };
async function pendingVerification(email:string,intent:FormDataEntryValue|null){
 (await cookies()).set('cr_pending_verification',JSON.stringify({email,intent:intent==='assessment-results'||intent==='engineering-results'?intent:undefined}),{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',maxAge:1800});
 return {verificationRequired:true,email,message:'A six-digit code has been sent to your inbox. Enter it to finish creating your account.'};
}
export async function authenticate(mode: 'login' | 'signup', _: AuthState, form: FormData): Promise<AuthState> {
  const testEmail=String(form.get('email')||'').trim().toLowerCase();
  if(testEmail.endsWith('@collegeradar.test')){
    if(!testingEnabled() || mode!=='login' || !await startCredentialTestAccount(testEmail,String(form.get('password')||'')))return {error:'Incorrect local test email or password. Test accounts work on localhost only.'};
    revalidatePath('/', 'layout');
    return {success:true};
  }
  const email = String(form.get('email') || '').trim().toLowerCase();
  const password = String(form.get('password') || '');
  const name = String(form.get('name') || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return { error: 'Enter a valid email address.' };
  if (password.length < (mode === 'signup' ? 12 : 1) || password.length > 128) return { error: 'Use a password between 12 and 128 characters.' };
  if (mode === 'signup' && (name.length < 2 || name.length > 80)) return { error: 'Enter a name between 2 and 80 characters.' };
  const kind = String(form.get('account_kind') || '');
  const yearInput = kind === 'student' ? String(form.get('admission_year') || '').trim() : '';
  const admissionYear = yearInput ? Number(yearInput) : null;
  if (mode === 'signup' && admissionYear !== null && (!Number.isInteger(admissionYear) || admissionYear < 1950 || admissionYear > 2027)) return { error: 'Enter an admission year between 1950 and 2027.' };
  if (mode === 'signup' && kind === 'student' && admissionYear === null) return { error: 'Enter your admission year.' };
  const requestedCollege = String(form.get('requested_college') || '').trim();
  if (mode === 'signup' && !['student','alumni','faculty','plus_two','parent'].includes(kind)) return { error: 'Choose the option that describes you.' };
  if (mode === 'signup' && ['student','alumni','faculty'].includes(kind) && (!requestedCollege || requestedCollege.length > 160)) return { error: 'Enter your college name.' };
  const client = await authClient();
  if (!client) return { error: 'Accounts are not available yet. Please try again once account setup is complete.' };
  if (mode === 'signup') {
    const { data, error } = await client.auth.signUp({ email, password, options: { data: { display_name: name, account_kind: kind, requested_college: requestedCollege, admission_year: admissionYear } } });
    if (error) return { error: 'Unable to create your account. Try again later or log in if you already have an account.' };
    if (!data.session) return pendingVerification(email,form.get('return_intent'));
  } else {
    const { error } = await client.auth.signInWithPassword({ email, password });
    if (error) {
      if(error.code==='EMAIL_NOT_VERIFIED')return pendingVerification(email,form.get('return_intent'));
      return { error: 'Incorrect email or password. Please try again.' };
    }
  }
  const { data: { user } } = await client.auth.getUser();
  if (user && !user.email_confirmed_at) { await client.auth.signOut(); return { error: 'Confirm your email before joining community conversations.' }; }
  if (user) { const { error } = await client.rpc('verify_student_membership'); if (error) return { error: 'Account verification is unavailable. Please try again after setup is complete.' }; }
  revalidatePath('/', 'layout');
  const destination=await postLoginDestination();
  if (form.get('overlay') === 'true') return { success: true, redirectTo: form.get('return_intent') !== 'assessment-results' && destination === '/survey' ? destination : undefined };
  redirect(destination);
}

export async function finishEmailVerification(intent?:string):Promise<AuthState>{
 const client=await authClient();
 if(!client)return {error:'Account verification is unavailable. Please try again.'};
 const {data:{user}}=await client.auth.getUser();
 if(!user)return {success:true,redirectTo:'/?auth=login'};
 if(!user.email_confirmed_at)return {error:'Your email has not been verified yet. Enter the latest code from your inbox.'};
 const {error}=await client.rpc('verify_student_membership');
 if(error)return {error:'Your email is verified, but your college status could not be checked. Please try again.'};
 (await cookies()).delete('cr_pending_verification');
 revalidatePath('/','layout');
 return {success:true,redirectTo:intent==='engineering-results'?'/engineering-test?results=1':intent==='assessment-results'?'/#tools':await postLoginDestination()};
}

export async function signOut(): Promise<{error?:string}> {
  const store=await cookies();
  // Sign-out must not load the account, wake Postgres, or synchronize a profile.
  // Neon revokes the session and clears its cookies in the same request.
  if(store.getAll().some(cookie=>cookie.name.startsWith('__Secure-neon-auth.')||cookie.name.startsWith('neon-auth.'))){
    const { error } = await neonAuth.signOut();
    if (error) return {error:'Unable to log out. Please try again.'};
  }
  for(const name of ['cr_test_account','cr_test_account_sig','cr_test_survey','cr_test_messages','cr_test_suggestions','cr_pending_verification'])store.delete(name);
  store.delete({name:'auth_return_intent',path:'/auth'});
  store.delete({name:'community_onboarding',path:'/auth'});
  // The button performs a full navigation, dropping client caches and live
  // subscriptions. Avoid rebuilding the authenticated layout during logout.
  return {};
}

export async function assignRole(_: AuthState, form: FormData): Promise<AuthState> {
  const account = await requireAccount();
  if (account.role !== 'admin') return { error: 'Administrator access is required.' };
  if(account.test_mode)return {error:'Local admin preview cannot change live accounts.'};
  const id = String(form.get('id') || '');
  const role = form.get('role');
  const college = String(form.get('college_id') || '').trim();
  if (!isRole(role) || !/^[0-9a-f-]{36}$/i.test(id)) return { error: 'Choose a valid user and role.' };
  if ((role === 'student' || role === 'faculty') && !college) return { error: 'Choose a college for students and faculty.' };
  if (id === account.id) return { error: 'Ask another administrator to change your role.' };
  const client = await authClient();
  const { error } = await client!.rpc('assign_user_role', { target_id: id, new_role: role, new_college: college || null });
  if (error) return { error: 'The role could not be updated. Refresh the page and try again.' };
  revalidatePath('/admin');
  return { message: 'Role updated.' };
}


export async function authenticateWithGoogle(_: AuthState, form: FormData): Promise<AuthState> {
  const client = await authClient();
  if (!client) return { error: 'Google sign-in is unavailable right now. Please try again later.' };
  const origin = (await headers()).get('origin');
  if (!origin) return { error: 'Please refresh the page and try again.' };
  const store = await cookies();
  if (form.get('return_intent') === 'assessment-results' || form.get('return_intent') === 'engineering-results') {
    store.set('auth_return_intent', String(form.get('return_intent')), { httpOnly: true, secure: origin.startsWith('https:'), sameSite: 'lax', path: '/auth', maxAge: 600 });
  } else {
    store.delete({ name: 'auth_return_intent', path: '/auth' });
  }
  const name = String(form.get('name') || '').trim();
  const kind = String(form.get('account_kind') || '');
  if (form.get('mode') === 'signup') {
    const yearInput = kind === 'student' ? String(form.get('admission_year') || '') : '';
    const year = yearInput ? Number(yearInput) : null;
    const college = String(form.get('requested_college') || '').trim();
    if (!['student','alumni','faculty','plus_two','parent'].includes(kind) || name.length < 2 || name.length > 80) return { error: 'Enter your name and choose what best describes you.' };
    if (['student','alumni','faculty'].includes(kind) && (!college || college.length > 160)) return { error: 'Enter your college name.' };
    if (kind === 'student' && year === null) return { error: 'Enter your admission year.' };
    if (year !== null && (!Number.isInteger(year) || year < 1950 || year > 2027)) return { error: 'Enter a valid admission year.' };
    (await cookies()).set('community_onboarding', JSON.stringify({ name, kind, college, year }), { httpOnly: true, secure: origin.startsWith('https:'), sameSite: 'lax', path: '/auth', maxAge: 600 });
  } else {
    store.delete({name:'community_onboarding',path:'/auth'});
  }
  const { data, error } = await client.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: `${origin}/auth/callback` } });
  if (error || !data.url) return { error: 'Google sign-in could not start. Please try again.' };
  redirect(data.url);
}

export async function verifyEnrollment(_: AuthState, form: FormData): Promise<AuthState> {
 const account=await requireAccount();
 if(account.role!=='admin')return {error:'Administrator access required.'};
 if(account.test_mode)return {error:'Local admin preview cannot change live enrollment.'};
 const id=String(form.get('id')||'');
 const until=String(form.get('verified_until')||'');
 if(!/^[0-9a-f-]{36}$/i.test(id))return {error:'Invalid student account.'};
 if(until && (!/^\d{4}-\d{2}-\d{2}$/.test(until) || !Number.isFinite(Date.parse(until))))return {error:'Choose a valid expiry date.'};
 const client=await authClient();
 const {error}=await client!.rpc('verify_current_enrollment',{target_id:id,valid_until:until?`${until}T23:59:59+05:30`:null});
 if(error)return {error:'Check that this account has a student role and college. Expiry must be in the future and within one year.'};
 revalidatePath('/admin');revalidatePath('/survey');revalidatePath('/colleges/geck');
 return {message:until?'Enrollment verification saved.':'Enrollment verification revoked.'};
}
