import { getAccount } from '@/lib/auth/server';
import { createRealtime, rawSql } from '@neon/realtime/server';

export async function GET() {
  const account=await getAccount();
  if(!account || account.test_mode)return Response.json({error:'Sign in to receive live updates.'},{status:401});
  if(!process.env.NEON_REALTIME_SECRET || !process.env.NEON_REALTIME_URL)return Response.json({error:'Live updates are unavailable.'},{status:503});
  const realtime=createRealtime({secret:process.env.NEON_REALTIME_SECRET,db:'neondb'});
  // Realtime does not apply RLS. Membership stays INSIDE the live SQL so a
  // revoked college role stops receiving even an already-sealed subscription.
  // Keep SQL and parameters stable across capability renewals. The authenticated
  // account reader clears expired restrictions before issuing capabilities.
  const query=rawSql<{id:string;created_at:string}>(`SELECT m.id,m.created_at,viewer.access_version FROM cr_live.messages m
    JOIN cr_live.members viewer ON viewer.id=$1::uuid
    WHERE m.space IN ('global','updates','events')
    OR (m.space='intercollege' AND viewer.email_verified AND viewer.suspended_until IS NULL AND (viewer.role='admin' OR (viewer.role IN ('student','faculty') AND viewer.college_id IS NOT NULL)))
    OR (m.space='college' AND viewer.email_verified AND viewer.suspended_until IS NULL AND (viewer.role='admin' OR (viewer.role IN ('student','faculty') AND viewer.college_id=m.college_id)))
    ORDER BY m.created_at DESC LIMIT 100`,[account.id]);
  const suggestions=rawSql<{id:string;created_at:string}>(`SELECT s.id,s.created_at,viewer.access_version FROM cr_live.suggestions s JOIN cr_live.members viewer ON viewer.id=$1::uuid ORDER BY s.created_at DESC LIMIT 100`,[account.id]);
  return Response.json({url:process.env.NEON_REALTIME_URL,messages:await realtime.seal({query}),suggestions:await realtime.seal({query:suggestions})},{headers:{'Cache-Control':'private, no-store'}});
}
