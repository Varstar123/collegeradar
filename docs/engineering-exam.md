# Engineering discovery exam

`/engineering-test` replaces the homepage assessment popup. Anonymous visitors can start, save and submit. Only **See results** requests a verified login. The HttpOnly browser cookie preserves the attempt through password, OTP and Google sign-in. The first account to open the report owns it.

## Research and question count

There is no universal aptitude-test question count. Published formats differ, including between versions of the same product:

- [NTA CBT instructions](https://nta.ac.in/Download/Notice/Notice_20201216000000.pdf) describe a server countdown, a numbered question palette, Save & Next, review marking, and five answer states. Its paper-specific duration is not a general aptitude-test standard.
- [SHL Verify G+ multiple-choice factsheet](https://service.shl.com/docs/Verify_G%20plus_Fact_Sheet.pdf) describes 30 questions in at most 36 minutes across numerical, deductive and inductive reasoning. Its [interactive version](https://service.shl.com/docs/Verify%20Interactive%20G%20plus%20Factsheet.pdf) has a different count (up to 24). Neither makes 30 a universal requirement.
- [O*NET Interest Profiler](https://www.onetcenter.org/IP.html) offers 30- and 60-question occupational-interest inventories. Interests are distinct from ability. CollegeRadar does not implement or claim O*NET scoring.

CollegeRadar's original **pilot** therefore uses 30 reasoning questions in 36 minutes as a practical starting format, plus 20 untimed project-interest prompts. Reasoning has six questions each for numerical, logical, spatial, mechanical and systems/data reasoning. Interests have four prompts each for computing, electronics, mechanical, civil and process engineering. The interest count is our balanced pilot design, not a psychometric standard. Total: 50 questions. All items are original; no SHL or NTA exam items are copied. Reasoning tasks are foundational engineering scenarios, not a full JEE syllabus exam.

One point per correct reasoning answer, zero for incorrect/unanswered; no negative marking. Interest choices score 0–3, reported separately out of 12 per area. No combined suitability score, percentile, IQ, validated branch recommendation, or admission prediction. Validation, accessibility review and item difficulty/discrimination studies would be needed before stronger claims or high-stakes use.

## Behavior

The server starts an immutable 36-minute deadline. Reloading or leaving does not pause it. When it expires, the next read/write locks saved reasoning answers and moves to untimed interests. Navigation alone does not save a draft. Save & Next and Mark for Review & Next commit it. Answered-and-marked questions count. All 20 interest prompts must be answered before final submission. A confirmation summarizes answers, unanswered items and review flags. Starting a new attempt explicitly replaces the saved report; three starts per hour per browser identifier are allowed.

The palette uses text labels and distinct shapes/colours, not colour alone; the current question has an outline and aria-current. Radio groups work with keyboards. Mobile layout stacks the palette below the question, and motion respects reduced-motion settings.

## Security and limits

Following [OWASP's server-authoritative state-machine guidance](https://cheatsheetseries.owasp.org/cheatsheets/Business_Logic_Security_Cheat_Sheet.html), scoring, answer keys, immutable deadlines, permitted phases, revisions and report ownership are checked on the server. Question and option order are randomized once per attempt. Public payloads explicitly omit answer keys, explanations, option mappings and account binding. Correct answers are returned only after final submission and verified login.

An unguessable 256-bit HttpOnly SameSite cookie authorizes the guest attempt; only its SHA-256 digest is stored. Hosted requests persist in a private Neon table, with RLS enabled and no browser-role grants. Row locks serialize updates; stale revisions are rejected. Same-origin JSON is required for writes. One tab owns writes at a time, with explicit takeover; it is a convenience against conflicting saves, not foolproof proctoring. Reload preserves its tab identifier. Clear-cookie evasion of the per-browser start limit is possible.

Optional fullscreen and tab-away reminders use browser APIs. As [MDN documents](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API), background timers can be throttled, so the display is synchronized to the server and elapsed performance time. [Fullscreen](https://developer.mozilla.org/en-US/docs/Web/API/Fullscreen_API) remains user-controlled. Focus counters never change scores or disqualify anyone. No webcam, microphone, invasive shortcut/clipboard blocking, or claims of detecting outside help. These controls cannot prevent a second device. This is an exploratory tool, not a secure high-stakes examination platform.

Browser access expires after seven days of inactivity; a retake replaces the current attempt. Expired database rows can be removed by the operator with `DELETE FROM public.engineering_exam_attempts WHERE updated_at < now() - interval '7 days'`. Until that cleanup runs, expired rows remain stored but inaccessible through the API. Localhost preview uses a separate ignored `.local/exam-*.json` store under the existing localhost-only test gate. Hosted failures never fall back to local storage.

## Verification

`node scripts/verify-engineering-exam.mjs` checks bank balance, randomized scoring, answer-key isolation, revision/tab controls, expiry, late-answer rejection, submission and ownership. Browser automation is maintained separately using Robot Framework, Qase and Jenkins. Apply the new SQL migration using `npm run db:migrate`, testing on an isolated Neon branch first.

The real Neon verification script is `node scripts/verify-engineering-exam-neon.mjs verify-engineering-<branch-name>`; it refuses non-verification branch names, creates only its own temporary attempt, tests real API persistence and server expiry, and removes that row afterward. Migration `202610280003_engineering_exam.sql` was verified on an isolated branch and then applied to the existing production database. The temporary branch was deleted. Browser login verification uses localhost test credentials; live Google OAuth and email OTP delivery were not exercised for this change.
