import { neonAuth } from '@/lib/neon/auth';
import {NextResponse,type NextRequest} from 'next/server';
import {testingEnabled} from '@/lib/auth/testing-config';
const managedAuth=neonAuth.middleware({loginUrl:'/login'});
export default function proxy(request:NextRequest){
 // Preview identities remain local; route/action authorization still runs.
 if(testingEnabled() && ['localhost','127.0.0.1','[::1]'].includes(request.nextUrl.hostname)
  && request.cookies.has('cr_test_account') && request.nextUrl.pathname!=='/auth/callback')return NextResponse.next();
 return managedAuth(request);
}
// Neon exchanges its OAuth verifier on the callback before the route reads the
// session. The SDK treats this callback as public while completing the exchange.
export const config = {matcher:['/auth/callback','/account/:path*','/admin/:path*','/survey/:path*']};
