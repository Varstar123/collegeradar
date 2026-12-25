# Deployed community verification — 25 December 2026

Target: https://collegeradar.vercel.app/community. Checks cover selected security, functional and browser cases; they do not prove every possible edge case.

## Findings and repair

Authenticated mobile browsing reproduced an indefinite chat loading state even though sending successfully inserted the message. Session identity synchronization rewrote the confirmation timestamp on every read. The auth-user trigger treated each rewrite as a permission change, bumped the community access version and caused repeated chat remounts.

`202612250002_stable_identity_access.sql` restricts invalidation to changed email or verified/unverified state. It was rehearsed on `verify-community-pending-20261225` and applied to production. `lib/neon/identity.ts` also avoids redundant writes and preserves the original confirmation timestamp. The SQL regression proves ten repeated identity reads cause no writes/version changes, while genuine identity transitions still invalidate access. A stale chat-lifecycle test harness was repaired to include browser URL globals and identify message state without depending on its hook index.

## Confirmed checks

After applying the trigger fix, all 11 authenticated deployed mobile UI cases passed: verified composer, persisted send, maximum-three-college selection/removal, reply cancellation, persisted reply/quote/original navigation, reaction round trip, deletion confirmation/cancellation, confirmed deletion with safe orphaned reply, poll creation/voting, no mobile overflow, and no runtime exceptions. The browser test account and content were cleaned up.

- Fifteen deployed guest browser cases: guest composer/actions absent, message-menu keyboard navigation and focus restoration, safe search/empty state, Intercollege gate, Questions/filter, Events, Suggestions, auth dialog Escape, layouts at 320/390/768/1440px, private deep links, unknown questions and no JavaScript runtime exceptions.
- Live negative actions: anonymous sending, reactions, votes, deletion, mention acknowledgement and suggestions denied; private/invalid room reads denied; cross-origin action denied. Guest poster upload denied, unknown poster returns 404, unsupported HTTP methods return 405.
- Live service checks reached signup, invalid OTP and unverified-login denial, resend, password login, profile ownership, SVG rejection, real Postgres/Realtime message delivery, reactions, poll votes, preload and survey role restrictions.
- Longer live subscription tests exposed renewal defects: capabilities expire after 60 seconds; the test harness omitted renewal, and the application query changed its timestamp parameter on each issuance, violating the SDK's same-fingerprint renewal contract. Both were corrected. A stable query uses the live suspension marker; an account-scoped database function clears only the current actor's expired restrictions before issuing capabilities. Tests confirm stable fingerprints, expiry handling, and preservation of other accounts and unexpired restrictions. The integration harness now uses the SDK's renewal controller.
- Isolated SQL tests pass for four-role permissions, mute/suspension, live membership markers, scoped publisher grants, moderation/report privacy and appeals, reply threads and hidden originals, mention validation/cooldown/receipt isolation, and student-only-domain role escalation boundaries.
- Cache isolation/eviction, refresh lifecycle and event policy regressions pass. Production build passes.

## Remaining concerns

- Production has zero administrators. Reviewed college-role approvals and moderation need an initial trusted site administrator; do not automatically promote the Neon account owner.
- A live authenticated preload measured about 5.1 seconds in one run. This is not a latency percentile or a load test.
- Eight npm audit findings remain in the transitive email-rendering/parser dependency chain, documented in `community-mentions.md`.
- Synthetic accounts are explicitly verified solely for tests and cleaned up with their messages. This does not verify real mailbox delivery, Google OAuth, actual enrollment, or a human moderation process.
- Browser screenshots/results and deployed-build action-ID adapters are kept under ignored `.local/browser-check/`; credentials and session cookies are not committed.

`202612250003_expired_community_restrictions.sql` was tested on the isolated branch and applied to production. It exposes no target-account argument, never clears future restrictions, and is unavailable to anonymous users. The application reader invokes it before returning trusted permissions.
