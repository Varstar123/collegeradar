import { NextResponse, type NextRequest } from 'next/server';
import type { EmailOtpType } from '@supabase/supabase-js';
import { authClient, postLoginDestination } from '@/lib/auth/server';

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get('token_hash');
  const type = request.nextUrl.searchParams.get('type');
  const client = await authClient();
  if (client && token && type === 'signup') {
    const { error } = await client.auth.verifyOtp({ token_hash: token, type: type as EmailOtpType });
    if (!error) { await client.rpc('verify_student_membership'); return NextResponse.redirect(new URL(await postLoginDestination(), request.url)); }
  }
  return NextResponse.redirect(new URL('/login?confirmation=failed', request.url));
}
