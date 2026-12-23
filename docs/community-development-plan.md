# CollegeRadar Community development plan

Prepared 29 October 2026. This is a researched proposal on top of the existing repository, not an implemented release. No application permissions, production data or database schemas are changed by this document.

## Direction

Keep one Community workspace with role-aware tools, not four separate applications. Its purpose is to help admission-seeking students and parents get useful answers from college students and faculty, while giving administrators a manageable publishing and moderation workflow.

Use the current four spaces: Global chat, Intercollege, Events & posters, Suggestion box. Add **Questions** as a view within Global rather than creating a large new sidebar. Give official updates a pinned strip and an “All updates” view. Retain the profile icon at the bottom of the sidebar, Community-only dark mode, responsive navigation and restrained interaction animations.

Regular user means an admission seeker/student, parent, or other member without college-level access. College student means a college-linked student account. Existing alumni remain in the regular Community permission tier with their alumni identity; their college-page written-review eligibility remains separate. Signed-out visitors remain readers of public spaces, not a fifth access module.

## What the current code already provides

| Area | Repository baseline | Gap to address |
| --- | --- | --- |
| Roles | `member`, `student`, `faculty`, `admin`; signup `account_kind` distinguishes student/parent/alumni identities | Community currently groups student and faculty into one `college` module |
| Conversations | Global, restricted shared Intercollege, events messages and separate suggestions | No persistent question/topic structure or event records |
| Chat interactions | Three-dot actions, original-message navigation, replies, reactions, polls, confirmed deletion | Preserve these during every migration |
| Database authorization | Neon Postgres, RLS, verified-email checks, server-derived author/college details | Add action-specific privileges, suspension and moderation enforcement |
| Delivery | Account-scoped memory cache, preload, skeletons, Realtime change markers, periodic refresh | Avoid overlapping refreshes; improve recovery and revocation behavior |
| Discovery | Search filters loaded messages | Add permission-scoped search of persisted history and pagination |
| Unread indicators | Browser/account-specific read markers and navbar/room dots | Synchronize across devices; separate room activity from personal notifications |
| Admin tools | Localhost-only message/user controls, prompts and updates; real account-role assignment exists separately | Newer content/moderation tools need a production backend and audit trail |
| Events | Student/faculty can currently post ordinary messages into events | Dates, venue, posters, approval, expiry and registration links are absent |
| Suggestions | Real suggestions and net-vote ranking; editable prompt examples are local | Persist prompts and add admin responses/statuses |

Baseline files: `components/community.tsx`, `lib/community-permissions.ts`, `app/community/actions.ts`, `components/community-chat.tsx`, `components/suggestion-box.tsx`, `components/use-community-activity.ts`, `app/api/community/live/route.ts`, `lib/community-preload-reader.ts`, `app/admin/local-actions.ts`, `neon/migrations/application/202610250006_intercollege.sql`.

Historical `space='college'` messages have a separate campus privacy boundary. Do not convert them into shared Intercollege messages or expose them through search, previews, reports or migration backfills.

## The four modules

### Regular user: admission-seeking student / parent

- Read public chat, questions, published events, official updates and suggestions.
- After email verification, ask questions, reply, chat, react, vote and submit suggestions.
- Follow useful discussions and colleges; save questions; report content or hide another user's posts from their own view.
- Read clear identity labels so a parent can distinguish student experience from faculty guidance and admin notices.
- See a concise explanation of restricted Intercollege access; do not require a college association for a parent account.

### College student

- All regular-user tools plus existing Intercollege access.
- Display the college association beside contributions where relevant.
- Answer campus-life questions and create polls; submit event proposals for publication review.
- Keep numeric college surveys restricted to the existing verified-current-enrollment policy. Posting to Community does not automatically grant survey eligibility.
- Keep written college reviews linked to their existing college-page workflow; link to them rather than creating duplicate review scores inside chat.

### Faculty

- Existing student/faculty Intercollege access, plus all public conversation tools.
- Prioritize unanswered questions by their college or subject area; contribute explanations and source links.
- Submit events, guidance sessions and proposed college notices.
- After explicit, scoped publisher approval, publish college notices for their own institution. A faculty answer is not automatically an official institutional statement.
- No default power to read private account data, suspend users, alter surveys, erase criticism or moderate unrelated colleges.

### Admin

- Existing three profile entry points remain: college editing, people/content moderation and suggestion-prompt management. Community's update-portal entry remains recognizable.
- Production moderation inbox for reported messages, questions, event submissions and college reviews.
- Publish/schedule/expire site updates; approve event proposals; manage suggestion statuses and official replies.
- Review faculty publisher requests, set scoped capabilities and revoke access.
- Apply warnings, time-limited mutes or suspensions with a reason and an audit entry; restore content when appropriate; process appeals.
- Administrative access to restricted content must be purposeful, disclosed and audited. Do not turn user monitoring into unrestricted browsing of private account details.

## Proposed permission matrix

All contributions require a confirmed email, an active account and permission for the target space. “Submit” is different from “publish.”

| Action | Regular user | College student | Faculty | Admin |
| --- | --- | --- | --- | --- |
| Read public spaces / published events / updates | Yes | Yes | Yes | Yes |
| Public chat, questions, replies, reactions, polls | Yes | Yes | Yes | Yes |
| Read/post Intercollege | No | Yes, college-linked | Yes, college-linked | Yes |
| Suggestions and votes | Yes | Yes | Yes | Yes |
| Submit event for approval | No initially | Yes | Yes | Yes |
| Publish approved event | No | No initially | Only explicit own-college publisher scope | Yes |
| Publish official college notice | No | No | Only explicit own-college publisher scope | Yes |
| Publish site-wide update | No | No | No | Yes |
| Report content / hide user locally | Yes | Yes | Yes | Yes |
| Decide reports / warn / mute / suspend | No | No | No by default | Yes |
| Change platform roles or publisher grants | No | No | No | Yes, with audit |

Do not silently remove current event-chat posting while introducing approvals. First add a structured event-submission flow, communicate the change, then apply the new publishing policy. Preserve old event messages as historical conversation, not fabricated event cards.

## Identity and authorization

Reuse `profiles.role`; keep `account_kind` for descriptive identity. Add scoped capabilities for extra powers rather than creating another top-level role. Example: `publish_college_notice` for a particular college.

Current behavior promotes the selected student/faculty identity when a recognized college mailbox is verified. Preserve those basic chat permissions during this upgrade. However, mailbox ownership and self-selected identity must not be advertised as independently verified employment. Require admin-reviewed faculty identity and an explicit capability before granting official publishing. Show “college email confirmed” separately from “reviewed faculty publisher.” Self-declared alumni are not a fifth privileged Community role.

Create one server-side policy interface for read, post, react, vote, upload, publish and moderate. Inputs include role, email verification, account status, college association, target audience and capability grants. Reflect it in UI affordances, but enforce it in server actions, SQL/RLS, search, uploads, exports, previews and Realtime authorization.

Unknown actions default to denied. A mute prevents contributions across messages, questions, reactions, votes, suggestions and uploads while allowing permitted reading. Suspension removes signed-in private access and mutations; public content remains readable as it is for any signed-out visitor. Role changes and suspensions must invalidate cached permissions and stop already-open subscriptions from receiving restricted changes.

## Space behavior

### Global: chat plus Questions

Keep quick chat intact. Add a Questions view with a title, body, one primary topic tag and optional college reference. Initial tags: admissions, courses, fees, campus life and career guidance. English/Malayalam can be a separate language filter.

Each question has a stable permalink, original message, replies, follow/save actions and an open/resolved state. The question author or admin can select a helpful answer; a faculty role does not automatically make an answer accepted or official. Distinguish sourced admissions facts from personal opinions. Search older questions before showing an empty result or encouraging duplicates.

Use thread-root metadata derived on the server and preserve existing `reply_to` semantics. Validate that root, reply, audience and college scope agree. No cross-space reply previews that reveal restricted content.

### Intercollege

Keep it as one shared student/faculty conversation, not an unrestricted collection of college-private rooms. Retain college labels, polls, reactions, replies and report actions. Add optional subject/topic filters and a short conduct reminder. A new private “My college” room can be considered after the core release, using the existing campus authorization boundary.

### Events & posters

Use a gallery/list of real event records, with title, organizer, college, audience, start/end date and timezone, venue or online mode, registration deadline/link, optional cost and an accessible poster description. Display upcoming events first; archive expired ones. Do not invent attendance or popularity counts.

Workflow: draft → submitted → changes requested / approved → published → expired or cancelled. Significant edits to a published event require reapproval unless made by a scoped publisher/admin. Preserve an update history and notify followers of cancellation. Regular members can save events or open the organizer's registration link; on-platform RSVP can wait until genuinely needed.

Posters belong in object storage, with metadata/ownership in Postgres. Initial proposal: JPEG/PNG/WebP only, maximum 5 MB, server-checked signatures and dimensions, randomized object keys, metadata stripping and re-encoding. Reject SVG and arbitrary HTML/documents initially. Quarantine uploads until validation; protect private assets according to audience. Select or confirm storage provisioning before implementing uploads.

### Suggestion box

Preserve actual votes and their current net-vote ordering. Add tags, an admin reply and status: submitted, reviewing, planned, in progress, shipped or declined. A declined idea needs a brief reason. Editing starter prompts must not overwrite submitted ideas or reset votes. Prompt publishing and status changes move from local JSON to audited production storage.

### Official updates

Use the existing announcement concept as a small pinned strip with an “All updates” view, not an obstructive popup. Updates support public/college audience, source link when factual, publish/expiry times and revision history. Announcements are read-only initially; discussion can link to a public question/thread.

## Moderation and privacy

Add Report to existing three-dot menus, alongside replies/reactions/owned-message deletion. Reasons: spam or promotion, harassment, misleading admissions information, personal information exposure, and other. Reporting a restricted message must not make its contents visible to unauthorized readers.

The admin queue shows the target, permitted context, reports and decision history. Admin chooses dismiss, request edit, hide/restore, warn, mute, suspend or escalate. Record actor, reason, scope, timestamp and expiry. Notify the author of a decision and provide an appeal path. Reporter identity is private. Report volume alone should not automatically ban someone; guard against coordinated reporting.

Use server-enforced posting/upload/report limits, duplicate-content checks and slow mode where needed. New-account restrictions are anti-spam controls, not a route to gaining student/faculty/admin privileges through activity. Automated flags assist human review; do not present them as certain judgments.

For hide/delete, keep a visible unavailable-message placeholder so replies and original-message navigation still make sense. Restrict retained moderation evidence, define its retention schedule before production launch and avoid copying message bodies or email addresses into ordinary logs. No direct messaging, public phone numbers, public presence/last-seen tracking or student-document uploads in the first release.

## Changes to the existing technical architecture

Keep Next.js, Neon Auth, Postgres/RLS, the current chat components and Realtime invalidation. Do not replace the system with Discord or Discourse; use their patterns selectively.

Candidate additive schema, finalized phase by phase:

- `community_topics`, message thread-root metadata, tags and question state.
- `community_events`, asset metadata and event publication/revision records.
- `community_announcements`, `community_suggestion_prompts`, suggestion status/admin-response fields.
- `community_reports`, `community_moderation_actions`, account restrictions and appeals.
- `community_capability_grants` for scoped publishers; review decisions and expiry/revocation.
- `community_read_state`, followed topics, saved items and notifications as later increments.

Every table needs explicit grants, RLS, indexes, deletion behavior and negative authorization tests. Production admin operations must use authenticated, audited server procedures. Keep localhost fixture data isolated; never migrate it into live Community content.

The current Realtime architecture sends minimal change markers and fetches content through RLS. Preserve that separation. Extend markers for event publication, moderation and edits without streaming private bodies. Private metadata counts and room activity also require authorization. Reconnect with fresh permissions and a catch-up fetch; treat a received marker as a reason to refetch, not permission to display content.

Keep preloading, but bound it to useful recent history and the viewer's accessible rooms. Reuse current request deduplication and account-scoped caches. Add cursor-based older-message pagination and database-backed, indexed search that applies the same room/audience policy. Use realtime as the primary refresh path, with a single backoff/visibility-aware polling fallback instead of multiple constant poll loops.

Keep navbar red dots for new accessible content from other people. Persist read cursors per account and room/scope so devices agree. Personal notifications initially cover replies to the user and followed threads; respect mute preferences and never mark a room read while hidden, searching or scrolled away from the latest messages.

## Delivery order and release gates

1. **Permission and production-admin foundation.** Split the merged student/faculty policy, define capabilities, account restrictions and production admin procedures. Add role/college/revocation tests before exposing new buttons. Preserve current posting rights during transition. Done when direct requests, RLS, search/preload and open subscriptions all enforce the same rules.
2. **Moderation and official updates.** Ship report actions, queue, reasoned decisions, appeals entry, audited updates and persisted suggestion prompts/statuses. Done when a reported private message remains private, hidden messages leave safe placeholders, and suspension applies across all mutation paths.
3. **Searchable Questions.** Add structured question view, tags, permalinks, thread roots, resolved/helpful answers, history search and pagination. Done when old messages/replies still work and old questions can be found without loading the whole chat.
4. **Structured events.** Introduce proposals, validation, approval, posters, scoped publishers and expiry; then transition away from using free-form chat as the event catalogue. Done when unauthorized publication is rejected, cancelled/expired events are clear and images have accessible descriptions.
5. **Read-state and delivery polish.** Synchronize unread state, follow/save controls and personal notifications; consolidate refreshes and test degraded networks. Done when account switching and revocation clear inaccessible caches and reconnect catches up without duplicates or scroll jumps.

Pilot the new flows with GEC Kozhikode's student/faculty test coverage before broadening administrative publishing. Use isolated Neon branches for migrations, preserve production rows, keep features behind explicit rollout flags and retain a path back to the existing chat view. Do not fabricate a busy community for launch.

## Acceptance and measurement

- Four roles × public/private audiences × read/write/react/vote/upload/publish/moderate, including unverified, muted, suspended, wrong-college and revoked users.
- Student A cannot read another campus's historical private room; regular users cannot obtain Intercollege content through IDs, search, previews, preloads or subscriptions.
- Official publishing requires reviewed scope; basic verified-email faculty chat access does not grant it.
- Replies, three-dot menus, reactions, polls, original-message navigation and confirmed owned deletion survive migrations.
- Mobile 320/390/768px, keyboard-only operation, readable contrast and reduced-motion support; Community dark theme remains scoped.
- Test reconnect, stale cache, duplicate submissions, large histories, repeated reports, malicious text/images and role changes during an open session.
- Monitor actual time to first useful messages, authorized search latency, question time-to-first-response, unresolved questions, moderation response time, repeat abuse, failed permissions and reconnect errors. Establish baselines before setting numerical targets; do not optimize for message volume or fabricated activity.

## Research informing the proposal

These sources inform patterns; all role rules and rollout choices above are recommendations specific to CollegeRadar, not requirements imposed by those products.

- [Discord Forum Channels FAQ](https://support.discord.com/hc/en-us/articles/6208479917079-Forum-Channels-FAQ): persistent topic-based discussions, tags, posting guidelines, search and text/media layouts. Applied to Questions and Events rather than replacing quick chat.
- [Discord Community Onboarding FAQ](https://support.discord.com/hc/en-us/articles/11074987197975-Community-Onboarding-FAQ): short questions and relevant channel discovery. Apply to interests and navigation only; self-selected onboarding must not grant privileged CollegeRadar roles.
- [Discourse Moderation Guide: Managing Content](https://meta.discourse.org/t/discourse-moderation-guide-part-3-managing-content/406266): flagging, consolidated review queues and recorded moderation context. We do not adopt a universal report-count auto-ban threshold.
- [OWASP Authorization Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html): least privilege, default denial, per-request checks and relationship-aware authorization. Applied to role plus college/audience/scope, including negative tests.
- [OWASP WebSocket Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/WebSocket_Security_Cheat_Sheet.html): authorization throughout a long-lived connection, revocation and validation. Applied to the existing Realtime subscription design and cache invalidation.
- [OWASP File Upload Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html): allowlisted formats, signature/size checks, safe filenames, storage boundaries and permission checks. Applied to proposed poster uploads.
