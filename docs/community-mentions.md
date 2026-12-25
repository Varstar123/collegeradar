# College mentions and community release checks

Implemented 23 December 2026. Messages can select up to three published colleges. Structured mention IDs are stored separately from plain text; typing a college name alone does not notify anyone. Individual mentions are not supported.

Confirmed student/faculty accounts whose trusted profile matches a tagged college see the latest 50 accessible mentions in Community, including durable per-account unread receipts. Recipients never come from client-supplied account IDs or signup college requests. Authors do not notify themselves. Mutes block contributions; suspensions also remove Intercollege access. Deleted and moderated messages disappear from notification queries. No email or device push is sent. Notifications refresh every 15 seconds while the page is visible and on live events.

The database validates published college IDs and a maximum of three selections and serializes college mentions per author with a one-minute cooldown. Existing message cooldowns, RLS, sender stamping, reply validation, reactions, polls and ownership checks remain in force. Reply quotes already navigate to originals and show an unavailable state after deletion. Local role fixtures cannot send college notifications.

## Verification and rollout

- `node scripts/verify-community-policy.mjs`: offline contribution permission matrix.
- `npm.cmd run typecheck` and `npm.cmd run build`.
- Neon CLI authentication was restored on 25 December; sign in again only if a later session expires.
- Create an isolated schema-only `verify-community-*` branch; apply existing migrations there first if needed.
- `node scripts/verify-college-mentions.mjs <branch>` validates the new schema and authorization inside a rolled-back transaction. It refuses ordinary branch names.
- Run the existing community permission, chat action, cache, preload and moderation integration checks on that isolated branch.
- Apply `202612230001_college_mentions.sql` through the migration runner before deploying the application. It was applied to production after isolated branch verification on 25 December.
- In real browsers test two same-college accounts and a different-college account: send a mention, inspect unread status, open the original, mark read, reload, revoke membership, hide/delete the message, and verify isolation. Test global and Intercollege replies and polls on mobile and keyboard.

## Reviewed college identity policy

The follow-up `202612250001_reviewed_college_identity.sql` removes self-selected role escalation on shared institutional email domains. Only independently approved student-only domains may auto-grant student membership after mailbox verification. Faculty and other student claims require the existing administrator role-assignment workflow. Production was audited before rollout: all three accounts were ordinary members, so no pre-existing privileged grants required reconciliation. Survey enrollment verification remains separate.

The separate Next.js security upgrade has been integrated into the active checkout (16.5.3). Passing UI policy checks is not proof of live SQL enforcement or complete application security.

## 25 December follow-up

Neon CLI authentication is restored. All pending community migrations were rehearsed on expiring branch `verify-community-pending-20261225`. Live SQL tests passed for college mentions, four-role permissions, hosted administration, moderation, question/reply threads, and event expiry. Synthetic fixtures were rolled back. The mention migration also grants the authenticated role insert permission on the new column, validated by actual mention insertion.

Production confirmation: mention schema and authenticated insert privilege are present; the strict student-only-domain procedure is installed. Realtime subscriptions use stable SQL and parameters rather than `now()` or a changing timestamp. Membership and suspension changes remain inside SQL; the authenticated reader clears only its own expired restrictions before issuing capabilities. See `community-live-verification.md` for the follow-up renewal and loading fixes.

Dependency follow-up: Next.js is 16.5.3 and the Better Auth override is 1.7.32. Eight high-severity npm audit findings remain in the SDK's transitive email-rendering/parser chain; compatible `npm audit fix` did not resolve them. A forced dependency replacement was not applied.

Real accounts now read hosted chat even when localhost preview mode is enabled; only preview actors (or anonymous preview browsing) use local message storage. Hosted preload responses include mention and question-thread metadata.

Final application verification: `npm.cmd run verify:neon -- --verified-fixture` passed all service checks after the Realtime and storage-routing fixes, including signup/OTP rejection and resend endpoints, login/session/profile, live messages, reactions/polls, preload, survey role boundaries, private marker revocation, and logout. Temporary accounts and content were cleaned up. Synthetic verification does not prove inbox receipt or Google OAuth. Production has no initial administrator; selecting a verified site account for that role remains a user decision.
