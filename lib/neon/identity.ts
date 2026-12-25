import 'server-only';
import { createHash } from 'node:crypto';
import { pool } from './database';

export async function synchronizeIdentity(user: {id: string; email: string; name?: string; emailVerified: boolean}, metadata?: Record<string, unknown>) {
  // Neon IDs are opaque. A stable UUID bridge preserves existing FK contracts.
  const hash = createHash('sha256').update(`neon:${user.id}`).digest('hex').slice(0, 32);
  const id = `${hash.slice(0,8)}-${hash.slice(8,12)}-${hash.slice(12,16)}-${hash.slice(16,20)}-${hash.slice(20)}`;
  await pool.query(`INSERT INTO auth.users(id,external_id,email,email_confirmed_at,raw_user_meta_data)
    VALUES($1,$2,$3,CASE WHEN $4 THEN now() ELSE NULL END,$5)
    ON CONFLICT(external_id) DO UPDATE SET email=excluded.email,
      email_confirmed_at=CASE
        WHEN excluded.email_confirmed_at IS NULL THEN NULL
        WHEN auth.users.email=excluded.email THEN coalesce(auth.users.email_confirmed_at,excluded.email_confirmed_at)
        ELSE excluded.email_confirmed_at END
    WHERE auth.users.email IS DISTINCT FROM excluded.email
       OR (auth.users.email_confirmed_at IS NOT NULL) IS DISTINCT FROM (excluded.email_confirmed_at IS NOT NULL)`,
    [id,user.id,user.email,user.emailVerified,JSON.stringify({display_name:user.name || 'Member',...metadata})]);
  return {id,email:user.email,email_confirmed_at:user.emailVerified ? 'verified' : null};
}
