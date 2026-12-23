# Local preview accounts

Use the regular sign-in form on localhost. All five accounts use the deliberately
public sample password `RadarLocal!2026`:

| Preview | Email |
| --- | --- |
| Guest | guest@collegeradar.test |
| Student | student@collegeradar.test |
| Alumni | alumni@collegeradar.test |
| Faculty | faculty@collegeradar.test |
| Admin | admin@collegeradar.test |

Set `COLLEGERADAR_TEST_MODE=true` in `.env.local` and restart the local server.
Set it back to `false` to test real Neon authentication. These accounts require
localhost (or loopback) and are disabled on Vercel. They do not send OTP emails
or create Neon users. Test community posts use shared local preview storage for moderation; survey
answers stay in browser cookies. Both are excluded from real messages and student averages. The admin preview
cannot read or edit live accounts, roles or enrollment records. Photo uploads
require a real account.

After building and starting the app on port 3004, run
`node scripts/verify-local-logins.mjs` to verify each preview account.
