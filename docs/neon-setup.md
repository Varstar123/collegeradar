# CollegeRadar on Neon

The local context links organization `org-polished-water-29466499`, project
`solitary-rain-78079814`, branch `production` (`br-morning-fog-a10t4w6t`),
in AWS Singapore. `.neon` and environment files are ignored by Git.

## Services

| Service | Application integration |
| --- | --- |
| Postgres | `lib/neon/database.ts` uses `pg`, Vercel's pool lifecycle helper, a small pooled connection limit, parameterized SQL, and transaction-local identity/roles. Existing community and survey procedures and RLS policies are retained. |
| Auth | `lib/neon/auth.ts` and `/api/auth/[...path]` use Neon's managed Next.js SDK. Existing signup/login actions, OAuth onboarding, assessment return intent, and role checks use Neon sessions. `/verify-email` supports managed email codes. |
| Functions | The `hello` slug is retained from CLI initialization, with display name **College directory**. `hello.ts` queries published college records. The app calls it with a server-only secret; uncredentialed calls return 401. |
| Realtime | `/api/community/live` verifies the session and seals authorized live queries. React bindings renew them and trigger existing chat/notification refreshes. Periodic refresh remains available for recovery and reaction/vote updates. |

Neon Realtime currently rejects RLS-enabled source tables. `cr_live` contains only
message/suggestion IDs, timestamps, routing fields, and membership needed to
authorize change markers. Database triggers keep these private projections in
sync. They contain no chat bodies or survey ratings, grant no access to application
roles, and are not in the query adapter's table allowlist. Membership conditions
are inside live SQL; revoking a college role removes private markers immediately.
Content reads/writes continue through the original RLS tables.

`auth.users` is an application-owned compatibility table, separate from
`neon_auth`. Only trusted server code synchronizes identity/email confirmation
from a verified Neon session. A stable UUID bridge preserves the original
foreign keys without assuming Neon IDs remain UUIDs. Self-described signup
metadata never grants student/faculty/admin roles.

## Environment and deployment

1. Install the CLI: `npm i -g neon@latest` (or use `npx neon@latest`).
2. `neon login` if credentials are missing.
3. Link a fresh checkout with:
   `neon init -y --org-id org-polished-water-29466499 --project-id solitary-rain-78079814 --branch production --services postgres,auth,functions,realtime --no-agent-setup`
4. Generate independent 32-byte random values for `NEON_AUTH_COOKIE_SECRET` and
   `NEON_FUNCTION_SECRET`, as shown in `.env.example`, before deploying this config.
5. `neon deploy -y` provisions/updates services and pulls their values into `.env`
   when it exists, otherwise `.env.local`. Preserve the two application secrets.
6. `npm run db:migrate` applies SQL through `DATABASE_URL_UNPOOLED`.
7. `npm run build`, then `npm run start -- --port 3001`.

All database passwords, auth cookie keys, Function secrets, and Realtime secrets
stay server-only. The public Realtime URL and short-lived authorized capabilities
are returned only after authentication; capabilities are never logged or stored.

Neon hosts these backend services, not the Next.js frontend. On the frontend
host, configure the same server environment values, set `APP_URL` to its actual
origin, rerun `neon deploy -y`, and add that origin to Neon Auth trusted domains
(`neon neon-auth domain add https://your-actual-host`). Localhost ports 3000/3001
are configured for Realtime. `https://collegeradar.vercel.app` was also added to
Neon Auth and Realtime allowed origins. No public frontend deployment was performed here.

Google OAuth needs its provider configuration in Neon Auth and Google Cloud;
the app uses Neon's managed provider callback and `/auth/callback` for its own
onboarding. Real mailbox delivery and a complete Google account login need
separate verification. Shared SMTP uses verification codes; production mail
should use the SMTP configuration described in Neon's production checklist.

Email OTP is now required and automatically sent on signup/unverified sign-in.
See [email verification and researched college domains](email-verification.md)
for the 15-domain registry, authorization boundaries, and delivery validation.

The SDK currently pins older transitive packages. `package.json` overrides
Better Auth to patch release 1.7.14 and Zod to 4.6.6; the integration checks run
against those versions. `npm audit` reported zero vulnerabilities after these
updates. Upstream optional UI/plugin peer warnings still occur at install time.

## Schema management

The migration runner applies the application-owned identity bridge, preserved
`neon/migrations/application/*.sql` in order, then Neon-specific changes. It tracks SHA-256
checksums, preserves historical migration ledger keys for existing databases, and refuses changes to an already applied migration. It uses a direct
connection, an advisory lock, and a transaction per migration; SQL BOMs are
removed before execution. Directory seeding is transactional and uses
`ON CONFLICT DO NOTHING`, preserving existing editorial changes.

The schema was rehearsed on `collegeradar-setup-validation` before production.
That temporary branch expires on 28 October 2026 at 18:00 UTC.
The optional `--branch` migration flag uses the installed Windows global CLI
to fetch that branch's connection without printing credentials.

No existing user data was migrated: the Neon production application schema was
empty before setup. No privileged real accounts, verified student domains,
ratings, or social activity were invented. Bootstrap a real initial admin only
after identifying its verified account through trusted database administration.
`COLLEGERADAR_TEST_MODE=false` is set locally for real service testing.

## Repeatable verification

With the production app running on port 3001:

```sh
npm run verify:neon -- --verified-fixture
```

The script calls actual Next.js form/actions and managed Auth endpoints, checks
the deployed Function, observes a real database insert over the Realtime socket,
round-trips reactions/polls, verifies role restrictions and private-feed
revocation, submits/withdraws a temporary student survey, and tests logout.
It cleans up its reserved `example.com` account and all temporary content.
`NEON_TEST_APP_URL` can override the local frontend origin.

The `--verified-fixture` flag marks **only that run's newly created synthetic
account** verified to exercise login/session flows. It never disables email
verification for the branch. Codes are hashed, so a real inbox is required to
prove email ownership verification end to end. Without the flag, the script
stops at that verification boundary and cleans up.
