import { neonAuth } from '@/lib/neon/auth';
export default neonAuth.middleware({loginUrl:'/login'});
// Neon exchanges its OAuth verifier on the callback before the route reads the
// session. The SDK treats this callback as public while completing the exchange.
export const config = {matcher:['/auth/callback','/account/:path*','/admin/:path*','/survey/:path*']};
