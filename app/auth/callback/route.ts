import { NextResponse, type NextRequest } from 'next/server';
import { cookies } from 'next/headers';
import { authClient, postLoginDestination } from '@/lib/auth/server';
export async function GET(request: NextRequest) {
 const client = await authClient();
 if (client) {
  const {data:{user}}=await client.auth.getUser();
  if (user) {
   const store = await cookies();
   const returnIntent = store.get('auth_return_intent')?.value;
   store.delete({name:'auth_return_intent',path:'/auth'});
   const intent = store.get('community_onboarding');
   store.delete({name:'community_onboarding',path:'/auth'});
   if (intent) {
    try {
     const details = JSON.parse(intent.value);
     const { error: profileError } = await client.rpc('complete_community_profile', { full_name: details.name, kind: details.kind, college: details.college || null, admission: details.year });
     if (profileError) return NextResponse.redirect(new URL('/login?profile=failed',request.url));
    } catch { return NextResponse.redirect(new URL('/login?profile=failed',request.url)); }
   }
   await client.rpc('verify_student_membership');
   return NextResponse.redirect(new URL(returnIntent === 'engineering-results' ? '/engineering-test?results=1' : returnIntent === 'assessment-results' ? '/#tools' : await postLoginDestination(),request.url));
  }
 }
 return NextResponse.redirect(new URL('/login?google=failed',request.url));
}
