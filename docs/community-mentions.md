# College mentions and community release checks

Implemented 23 December 2026. Messages can select up to three published colleges. Structured mention IDs are stored separately from plain text; typing a college name alone does not notify anyone. Individual mentions are not supported.

Confirmed student/faculty accounts whose trusted profile matches a tagged college see the latest 50 accessible mentions in Community, including durable per-account unread receipts. Recipients never come from client-supplied account IDs or signup college requests. Authors do not notify themselves. Mutes block contributions; suspensions also remove Intercollege access. Deleted and moderated messages disappear from notification queries. No email or device push is sent. Notifications refresh every 15 seconds while the page is visible and on live events.

The database validates published college IDs and a maximum of three selections and serializes college mentions per author with a one-minute cooldown. Existing message cooldowns, RLS, sender stamping, reply validation, reactions, polls and ownership checks remain in force. Reply quotes already navigate to originals and show an unavailable state after deletion. Local role fixtures cannot send college notifications.

## Verification and rollout

- `node scripts/verify-community-policy.mjs`: offline contribution permission matrix.
- `npm.cmd run typecheck` and `npm.cmd run build`.
- Sign into Neon with `neon login --profile DEFAULT`; the stored session rejected branch creation during implementation.
- Create an isolated schema-only `verify-community-*` branch; apply existing migrations there first if needed.
- `node scripts/verify-college-mentions.mjs <branch>` validates the new schema and authorization inside a rolled-back transaction. It refuses ordinary branch names.
- Run the existing community permission, chat action, cache, preload and moderation integration checks on that isolated branch.
- Apply `202612230001_college_mentions.sql` through the migration runner before deploying the application. It was not applied to production during implementation.
- In real browsers test two same-college accounts and a different-college account: send a mention, inspect unread status, open the original, mark read, reload, revoke membership, hide/delete the message, and verify isolation. Test global and Intercollege replies and polls on mobile and keyboard.

## Identity limitation requiring a production decision

The existing `202610280001_college_signup_roles.sql` assigns the self-selected student/faculty role after ownership of an allowlisted college mailbox is confirmed. That establishes college mailbox ownership, not occupation or current enrollment. Existing records do not identify whether each role came from manual review or this automatic assignment. Do not describe all such identities as independently verified. A stricter occupation policy requires a reviewed membership workflow and reconciliation of existing grants before rollout; survey enrollment verification is separate.

The current checkout also remains on Next.js 16.4.2; the separate security upgrade branch must be integrated and verified before public deployment. Passing UI policy checks is not proof of live SQL enforcement or complete application security.
