# Community implementation roadmap

29 October 2026. Implementation counterpart to [the researched product proposal](community-development-plan.md). Planning only: no migrations or runtime changes are executed by this roadmap.

## Delivery contract

Build incrementally on Next.js, Neon Auth, Postgres/RLS and the current Community components. Keep the four roles `member`, `student`, `faculty`, `admin`; regular-user identity remains in `account_kind`. Alumni retain existing Community access and their separate college-review workflow.

Preserve the existing chat, three-dot menu, replies, original-message navigation, reactions, polls, confirmed owned-message deletion, preload/loading states, account-scoped caching, unread dots, bottom-left profile icon and Community-only dark theme. Never expose historical college-private messages by converting them to Intercollege content.

Deliver each numbered package as a reviewable change with its own schema, application integration, tests and rollout gate. Do not land empty tables as if a feature is complete. Do not migrate localhost test accounts, messages, prompts or announcements into production.

## 0. Establish a reproducible baseline

**Work:** Record current permissions as test cases before changing the implementation. Run current chat/cache/preload, admin, role and theme checks. Separate existing failures from regressions. Document the fields supported by hosted college records versus the extra localhost admin fields.

**Files:** `lib/community-permissions.ts`, `scripts/verify-community-cache.mjs`, `scripts/verify-community-preload.mjs`, `app/admin/local-actions.ts`.

Create a small rollout configuration with server-owned flags for production admin, moderation, questions and structured events. Default unfinished features off; these flags must never bypass authorization. Test previews with an isolated Neon branch and synthetic accounts. Keep local signed-role fixtures available for fast UI tests.

**Gate:** Existing behavior is documented and reproducible. Deployment configuration and missing hosted admin columns are identified. No production rows have been altered.

## 1. Implement the four-role authorization foundation

**Deliverable:** One explicit authorization contract used by UI, server actions and database tests.

1. Replace the merged `normal | college | admin` model with four Community personas, while retaining a temporary compatibility adapter for callers.
2. Introduce named actions: read, post, reply, react, vote, submit event, upload poster, publish college notice, publish site update, review report and restrict account. Default unknown actions to denied.
3. Resolve a trusted request-scoped actor: account ID, role, email confirmation, college ID, restrictions, reviewed publishing grants and permission version. Browser-provided roles or college names never determine access.
4. Add scoped publisher grants with grantor, college, capability, creation/expiry/revocation details. Grant official publishing only after reviewed approval; leave existing college-mail student/faculty chat access intact.
5. Add restrictions with explicit scope, reason, actor and expiry. A Community mute blocks its contributions, reactions, votes and uploads. A Community suspension additionally removes private Community access. A broader site/account restriction must be named separately and enforced in the relevant survey/review/account actions, not silently assumed.
6. Increment an access version when roles, college membership, restrictions or grants change. Update cache identity and live membership markers. Open pages must refresh permissions and discard newly inaccessible content.

**Application files:**

- Add `lib/community/authorization.ts` for trusted server checks and `lib/community/policy.ts` for the shared decision shape; avoid importing database code into client bundles.
- Adapt `lib/community-permissions.ts`, `lib/auth/roles.ts`, `lib/auth/server.ts`, `app/community/actions.ts`, `app/community/suggestions.ts` and `components/community.tsx`.
- Update `lib/community-cache-key.ts`, `app/api/community/preload/route.ts`, `lib/community-preload-reader.ts`, `app/api/community/live/route.ts` and all mutation procedures.

**Schema:** Add capability grants, restrictions and permission version through new migration files. Extend the existing `cr_live` membership projection. Keep database eligibility predicates authoritative; do not let a server-side helper substitute for RLS.

**Tests:** Four roles plus anonymous, unverified, wrong-college, muted, suspended and revoked actors. Check direct calls, guessed message IDs, reactions, polls, suggestions, preload, search and already-open subscriptions. Include scope expiry and unknown-action denial.

**Gate:** UI, actions and SQL give equivalent authorization decisions. A regular user cannot obtain Intercollege data through any route; revocation clears it from an open client. Basic faculty identity does not confer official publishing.

## 2. Move the admin and publishing tools to production storage

**Deliverable:** The current admin entry points operate securely against Neon, while localhost fixtures remain isolated.

1. Keep the current three profile actions and Community update-portal entry.
2. Extract presentation from storage-specific code in `components/admin-workspace.tsx`. Use a shared typed service contract with separate local and hosted implementations.
3. Implement authenticated production admin actions in `app/admin/actions.ts`. Scope every query/procedure to the real admin actor; do not expose a service credential or arbitrary SQL interface.
4. Wire college editing only after matching form fields to hosted columns. Add missing columns with validation where necessary. Preserve factual course/cutoff data and existing publication state.
5. Add production account/message inspection with minimum necessary fields and pagination, not a download of all users/messages. Keep any private-room inspection purposeful and audited.
6. Add announcements with audience, source link, draft/published state, publication/expiry timestamps and revisions. Add the own-college publisher workflow from package 1. Server time determines visibility.
7. Store starter prompts in production rather than routing hosted clients to a localhost-content endpoint.

**Files:** `components/admin-workspace.tsx`, `components/account-panel.tsx`, `components/admin-announcements.tsx`, `components/suggestion-box.tsx`, `app/api/community/local-content/route.ts`; add typed `lib/community/admin-service.ts` and server actions. Keep `app/admin/local-actions.ts` gated to localhost.

**Schema:** `community_announcements`, announcement revisions, `community_suggestion_prompts`, admin audit events and any missing college-edit columns. Author/audit identity is server-derived. Public announcement queries return only published, audience-permitted records.

**Tests:** Regular/student/faculty users cannot invoke admin actions directly; drafts and expired/restricted notices do not leak; publisher scope cannot cross colleges; local fixtures never appear in hosted reads. College admin edits remain visible on their existing pages.

**Gate:** An authorized admin can publish an update, revise/expire it and manage prompts on a hosted preview. Audit entries identify who did what. Local and hosted mode labels remain clear.

## 3. Add reporting and production moderation

**Deliverable:** A complete report → decision → notification/appeal workflow, rather than only an admin delete button.

1. Add Report to `components/chat-message-menu.tsx` and equivalent question/event/review menus. Reuse the existing menu and dialog conventions, including X close controls.
2. Validate target visibility before accepting a report. Deduplicate repeat reports by the same user against the same target; enforce server limits.
3. Add a paginated admin queue with reason, target, authorized context, assignment/status and decision history.
4. Implement dismiss, hide, restore, request edit, warn, mute and suspend. Mutations use a transaction to update the target/restriction and append an audit decision.
5. Preserve safe placeholders for hidden/deleted originals so replies and original-message navigation still work. Never send hidden bodies via reply previews, caches or Realtime.
6. Notify affected users of the reason and expiry, and provide an appeal submission/status view. Keep reporter identity private.
7. Include college written reviews as a supported report target without merging their eligibility or rating rules into chat.

**Files:** Existing chat menu/feed, `components/college-reviews.tsx`, admin workspace; add `components/community-report-dialog.tsx`, `components/admin-moderation.tsx`, `app/community/moderation-actions.ts` and typed moderation models.

**Schema:** Reports, report decisions, appeals and soft-hide state. Prefer explicit target foreign keys/check constraints over an unchecked polymorphic target ID. Restrict report evidence and administrative notes to authorized reviewers. Define retention before enabling production evidence capture.

**Tests:** Unauthorized targets cannot be reported to extract content; other users cannot see reporters; duplicate/report flooding is bounded; repeated reports do not automatically ban a user; hide/restore changes all rendering paths; expired restrictions lift correctly; appeals preserve a traceable decision history.

**Gate:** Run a full moderation scenario across two browser accounts plus admin. Confirm private content stays private and legitimate criticism is not removed merely because its subject is faculty or a college.

## 4. Finish the suggestion workflow

**Deliverable:** Keep current ideas/votes, with production prompt management and clear admin progress updates.

Add status, category, official reply and status-change history. Only admins set reviewing/planned/in-progress/shipped/declined states; require a short reason for declining. Keep the existing net-vote ranking and one-user voting rules. Prompt changes must not alter submitted ideas or reset their votes.

**Files:** `app/community/suggestions.ts`, `lib/suggestions.ts`, `components/suggestion-box.tsx`, admin workspace. Extend existing tables instead of duplicating the suggestion/vote system.

**Tests/gate:** Existing vote totals and ranking survive migration; non-admin status changes fail; authors retain existing controls; admin replies and real status updates appear without synthetic activity counts.

## 5. Add Questions without replacing chat

**Deliverable:** A Chat / Questions switch inside Global, with persistent, searchable discussions.

1. Add topics with title, tag, optional college reference, audience, original message and open/resolved state.
2. Add server-derived thread-root metadata to existing messages. Existing `reply_to`, reactions, polls and message identifiers continue working.
3. Create question and first message in one transaction; enforce matching space/audience on every reply. Create no topics from arbitrary historic messages during migration.
4. Add question listing, thread panel/permalink, follow/save controls and author/admin helpful-answer selection. Faculty role alone must not determine an accepted or official answer.
5. Add cursor pagination ordered by server timestamp plus ID. Add bounded Postgres-backed history search under the same RLS policies; support English/Malayalam text using an appropriate simple/token or trigram search strategy validated against actual queries. Do not promise semantic search or add a search service for the first release.

**Files:** `components/community.tsx`, `components/community-chat.tsx`, `lib/community-message-reader.ts`; add `components/community-questions.tsx`, `components/community-question-thread.tsx`, `app/community/question-actions.ts` and `lib/community/question-reader.ts`.

**Schema:** Topics, thread-root metadata, tags/validated tag values, saved/followed topics and appropriate composite indexes. Validate accepted replies belong to the correct question and remain visible.

**Tests:** Old replies and original-message jumps still work; cross-space roots are rejected; question authors cannot accept another question's reply; hidden/removed answers have a safe state; searches cannot discover private text or infer private results via counts.

**Gate:** A parent asks a tagged question, a student/faculty member answers, the author resolves it, and a fresh account can find that public question later without loading the entire chat history.

## 6. Build structured Events & posters

**Deliverable:** Real event records, approval and safe poster uploads.

1. Create an event editor and list/calendar-friendly cards: title, organizer, college, audience, start/end timezone-aware times, venue/online mode, registration link/deadline, optional price and poster description.
2. Enforce a server-side state machine: draft → submitted → changes requested/approved → published → expired/cancelled. Material edits to published records require the appropriate publisher/admin decision.
3. Students/faculty submit; only admins or explicitly authorized own-college publishers publish. Published public events remain readable by regular users.
4. Select/provision object storage as an explicit dependency. Keep binaries outside Postgres. Validate image signature, size/dimensions and decoded content; strip metadata and re-encode; quarantine until ready. Use ownership-scoped keys and authorized delivery for private audiences.
5. Keep existing events messages available as a legacy conversation view. Introduce the new submission action before transitioning the default Events view. Historical messages do not become invented dated events.
6. Handle expiry from server timestamps during reads; use an idempotent scheduled task only for dependent reminders/cleanup. Provide cancellation and revised-date notices for followers.

**Files:** Add event editor/cards/actions/storage adapter; integrate with `components/community.tsx`, moderation and announcement services. Preserve existing chat behind its compatibility view.

**Schema:** Events, event revisions/publication decisions and asset metadata. No public attendee list or fabricated attendance counters.

**Tests:** Unauthorized upload/publish/edit requests fail; malformed/oversized files are rejected; unpublished/private posters cannot be fetched by outsiders; duplicate approvals are safe; registration deadlines and timezone boundaries are correct.

**Gate:** A student submits a poster event, admin requests a change and approves it, a parent sees it publicly, and cancellation/expiry behaves correctly. Uploads stay disabled if storage/validation dependencies are unfinished.

## 7. Synchronize unread state and improve delivery

**Deliverable:** Cross-device read state, useful personal notifications and resilient realtime delivery.

1. Persist monotonic per-account, per-space/scope read cursors on the server. Import a valid current browser cursor only into the same user's permitted scope; ignore arbitrary client-future timestamps and never expose private-room activity.
2. Keep room/navbar red dots for new visible content from others. Add personal notifications for replies and followed discussions; add preferences before email notifications.
3. Mark read only while visible and at the latest content, not when searching, hidden or scrolled upward.
4. Keep account/version-scoped preloading and request deduplication. Realtime markers trigger authorized fetches. Include edits, moderation, publication and role revocation in the invalidation design.
5. Consolidate independent pollers into one visibility-aware coordinator with reconnect/backoff and a limited fallback. Refresh permissions before reconnect/catch-up; drop newly unauthorized cached results and ignore late responses from an old account/version.
6. Preserve scroll position for history loading; only autoscroll when the user is already at the bottom. Display a new-message indicator otherwise.

**Files:** `components/use-community-activity.ts`, `lib/community-activity.ts`, `components/community-live.tsx`, `components/community-preload.tsx`, `components/community-message-cache.ts`, chat and suggestion refresh loops, `app/api/community/live/route.ts` and live projections.

**Schema:** Read cursors, personal notifications and preferences. Notification content, counts and destinations obey the original content's current audience, even after role changes.

**Tests/gate:** Two devices agree on read state; own posts do not create false unread dots; private notifications disappear after revocation; offline/reconnect catches up without duplicates; account switches never flash another user's cached messages.

## 8. Pilot and release

Pilot newly introduced flows with GEC Kozhikode before enabling scoped faculty publishing across colleges. This does not migrate or expose existing private messages, and the current public/shared conversations continue normally.

For every release candidate:

1. Create an isolated Neon verification branch. Apply **new** checksum-tracked migrations through `scripts/neon-migrate.mjs`; never edit already-applied SQL files.
2. Run meaningful role/ownership SQL tests with rollback, unit/service checks and the separate Robot Framework suite using role/label/text locators. Give retries only to genuinely flaky external/network paths; a permission failure must not be retried into a pass.
3. Run `npm run typecheck` and `npm run build`. Review desktop and 320/390/768px screenshots, keyboard focus, reduced motion and Community light/dark themes.
4. Exercise browser → server action → real test-branch Postgres → another browser for every new workflow. A local fixture success alone is not hosted authorization proof.
5. Apply tested additive migrations, deploy with the feature disabled, run hosted smoke checks, then enable for the pilot cohort. Remove temporary branches and test uploads.
6. Expand only after reviewing real errors, moderation workload, time to first useful answer and delivery latency. Establish baselines before choosing numeric targets; no fabricated engagement.

Rollback disables the new view/workflow while preserving data and the last compatible chat release. Do not roll back security fixes, restore revoked privileges, publish drafts, or delete new tables as an emergency UI rollback. Maintain compatibility readers while a schema rollout is in progress.

## Implementation test files to add

- `scripts/verify-community-permissions.mjs`: role/college/action contract and SQL policy equivalence.
- `scripts/verify-community-admin.mjs`: direct unauthorized calls, scoped publishing and audit writes.
- `scripts/verify-community-moderation.mjs`: visibility, restrictions, evidence privacy and appeals.
- `scripts/verify-community-topics.mjs`: thread constraints, safe search and answer ownership.
- Separate Robot Framework coverage for roles, moderation, questions, events and notifications, with Qase and Jenkins.

Extend the current chat/menu/theme/admin tests instead of replacing them. Add database-backed integration cases and production-like preview tests; do not hardcode production secrets or give localhost test credentials live privileges.

## Dependencies and first build

`Baseline → permissions → production admin → moderation → suggestions/questions → events → unread/delivery polish → pilot expansion`.

**First implementation slice:** package 0 and package 1. Deliver the four-role policy, explicit capability/restriction rules, database enforcement, cache/subscription revocation and their negative tests. The visible chat remains familiar. Then connect the current admin UI to production storage before adding more community surfaces.

Dependencies to settle when their package begins: first real production admin identity; who reviews faculty publisher requests; exact moderation-evidence retention; object-storage provider and validation path; and who reviews event submissions. These are deployment/content-operation decisions, not reasons to stop baseline and authorization work. No calendar promise is attached until those dependencies and the baseline failures are known.
