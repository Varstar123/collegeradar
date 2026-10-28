import { neonAuth } from '@/lib/neon/auth';
export default neonAuth.middleware({loginUrl:'/login'});
export const config = {matcher:['/account/:path*','/admin/:path*','/survey/:path*']};
