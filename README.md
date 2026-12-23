# CollegeRadar

A Next.js App Router application built with React and TypeScript, with Neon Postgres, managed authentication, Functions and Realtime. The original static prototype remains in `dist/` as a reference.

Includes searchable/filterable research candidates, browser-local shortlist and comparison, detailed profile shells, a six-question interest reflection, and a KEAM input flow that explicitly withholds predictions until verified cutoff data exists. The directory loads published records through a Neon Function. Neon Auth powers accounts; the interest assessment is guidance rather than a clinically validated instrument. External fonts have system fallbacks. College names and website links are initial research leads, not completed or verified profiles.

See VISION-AND-RESEARCH.md for the launch plan, data standards and team workflow.

## Research kit

The website includes a public research standard and downloadable claim-level CSV template. See [team playbook](research/TEAM-PLAYBOOK.md) for role assignments, interview prompts, review statuses and publication checks. Do not put interview identities or private evidence in `dist`, which is public.

## Launch gates

Complete and review the ten candidate profiles; import official cutoff records with year/round/category/quota provenance; validate any aptitude instrument with an assessment professional. Add a backend and editorial permissions before collecting submissions online. This static preview stores only shortlist IDs locally and does not submit student answers.

## GEC Kozhikode sample profile

Open `/gec-kozhikode.html` on the local server, or select GEC Kozhikode from the directory. Includes an official campus photo with enlargement, sticky section navigation, course filtering and shared local shortlist. College-reported facts link to their sources; financial, placement and experiential gaps are labelled. The photo is from https://www.geckkd.ac.in/image/about.jpeg (capture date and reuse licence unspecified; obtain permission or replace with an authorised image before publication). Sources reviewed 16 October 2026.


## Run the Next.js app

Use Node.js 22 or newer.

```sh
npm install
npm run dev
```

Open http://localhost:3000. Use `npm run build` and `npm start` for production, and `npm run typecheck` for TypeScript checks.

## Connect Neon

The active backend is Neon project `solitary-rain-78079814`, branch `production`, in organization `org-polished-water-29466499`. See [Neon setup and verification](docs/neon-setup.md) for architecture, environment variables, migrations, service checks, and remaining provider configuration.

`neon deploy -y` provisions the services in `neon.ts` and refreshes local environment values. `npm run db:migrate` applies checksum-tracked SQL and inserts the 139 factual CEE directory records without replacing existing rows. No reviews, votes, or social activity are seeded.

## Project structure

- `app/`: Next.js pages, layout, loading and error states; old HTML URLs redirect to the new routes.
- `components/`: React search, filters, shortlist, dialogs, interest reflection and course filter.
- `content/`: trusted, repository-owned editorial HTML reused from the prototype; parsed into React elements. Never put user-supplied HTML here.
- `lib/`: directory data and server-only Neon query/authentication layer.
- `neon/migrations/application/`: application schema, applied by the Neon migration runner; `neon/`: Neon setup and migrations.
- `public/`: campus image and research template.

Implementation follows the [Next.js App Router installation guide](https://nextjs.org/docs/app/getting-started/installation) and [Neon Auth Next.js guide](https://neon.com/docs/auth/quick-start/nextjs-api-only).

## Homepage hero images

Place PNG, JPEG, WebP, AVIF or GIF files in `heroimages/`. `npm run dev` and `npm run build` automatically copy them to `public/heroimages/` and generate the carousel list in filename order. Restart the dev server after changing the folder; rebuild before restarting production. Known question filenames use the Malayalam captions in `designs/question-banners/manifest.json` as alt text.

`heroimages/` holds the editable originals. The sync keeps one fingerprinted public copy per image, removes obsolete fingerprinted copies and redundant original-name copies, and leaves unchanged assets and the carousel manifest untouched. Keep the original images and caption manifest when cleaning project files.

The hero shows the complete artwork at 2:1, with previous/next arrows over the artwork on hover or keyboard focus, plus keyboard arrows and touch swipe. Slides crossfade every six seconds, including while hovered. Keyboard focus temporarily pauses rotation, which resumes when focus leaves. Reduced motion removes the crossfade. Images use Next.js image optimization. Mobile layouts keep the full banner visible and put controls below it.


## Community accounts and verification

Browsing and public community feeds are available to guests. Sending messages requires an account with a confirmed email. Signup records a self-described KTU student, alumni, faculty, student after Plus Two, or parent identity. Self-description never grants college permissions. Global messages persist in Neon Postgres; Realtime triggers immediate refresh, with periodic refresh retained for recovery. Campus messages are restricted by database policies; updates require an administrator, and events require verified college membership or an administrator.

Setup:

1. Apply all migrations in filename order, including `202610170001_accounts.sql` and `202610250001_community.sql`.
2. Configure the Neon environment variables from `.env.example` (see `docs/neon-setup.md`).
3. Keep email verification enabled in Neon Auth. `/verify-email` accepts verification codes; add the frontend origin to Neon Auth trusted domains.
4. Add independently verified **student-only** email domains to `public.student_email_domains` with their exact domain and existing college ID using the SQL editor. The list intentionally starts empty. Do not add generic providers or college domains shared by faculty and students. Confirmed email ownership plus an exact allowlisted domain match grants student membership at that college. Students with other email addresses remain members until an administrator verifies and assigns their role. Alumni and faculty claims require manual review; they can still use global chat with their existing email.
5. Provision the initial admin through trusted database administration; users cannot promote themselves. Use `/admin` for reviewed membership assignments.

Live validation after setup: create and confirm each account kind; verify guests can read but cannot insert messages; verify unconfirmed users cannot post even if email confirmation is disabled in provider settings; confirm student status only for an approved student-only domain; test campus isolation between two colleges, admin-only updates, own-message deletion, and the send cooldown. Mailbox ownership does not by itself prove enrollment or alumni/faculty status.


### Refined signup and Google sign-in

Apply `202610250002_signup_details.sql` after the community migration to persist admission years and OAuth onboarding details. Enable Google in Neon Auth with your Google OAuth credentials. Allow the frontend origin in Neon Auth and use the managed Neon Auth provider callback URL in Google Cloud. The Google button uses Neon?s OAuth callback, carries the self-described signup details, and does not grant student privileges. Google confirms ownership of its returned email; automatic student access still requires a student-only allowlisted domain. Alumni and faculty remain subject to administrator review.

## Verified current-student surveys

Apply `202610250003_student_surveys.sql` after earlier migrations. No survey scores or sample reviews are seeded. `/survey` provides 18 categories, with whole-number scores from 1 to 10. Faculty, classrooms and campus life are required; unfamiliar categories can be left unanswered. Students confirm their current enrollment and firsthand experience. One private response per account can be edited or withdrawn. The college comes from the verified profile, never a submitted college ID.

College-email ownership alone does not establish current enrollment. After validating current enrollment through trusted college evidence, administrators assign the student role and college in `/admin`, then set the enrollment verification expiry (within one year and no later than the evidenced enrollment end date). There is no automatic enrollment approval based on admission year or self-description. Changing role or college clears this verification. Expired/revoked verification excludes the response from public results and prevents new submissions. Do not put enrollment evidence into public tables or the repository.

All sign-in paths prompt student accounts (including pending student claims) without a recent response to visit `/survey`; taking the survey is optional and public browsing remains open. Guests, alumni, faculty and parents can read `/survey/results`. GECK's student-review section now uses the real survey results instead of sample testimonials. Results show per-category means, counts and latest response dates. Categories without responses remain unrated; fewer than five responses are labelled limited feedback. Public results include only surveys updated in the previous 12 months from students whose verification is currently valid. Responses are self-selected opinions, not independently audited institutional scores. Raw student IDs and individual survey rows are not publicly readable.

Deployment checks against a test Neon branch: confirm guests cannot read raw surveys or submit; members/faculty/alumni cannot submit; confirmed student accounts need current enrollment verification; cross-college writes fail; scores 0, 11, fractions, strings, unknown categories and missing required categories fail; repeated submission edits one response; category counts exclude unanswered ratings; different colleges remain isolated; revoking/expiring enrollment removes contributions; withdrawal removes the response; email/password, signup confirmation, Google callback and login overlay prompt the survey correctly. Live database and email checks require configured Neon credentials.


## Temporary local role testing

Local `.env.local` enables `COLLEGERADAR_TEST_MODE=true`. The regular Continue button accepts incomplete details and the selected student, alumni, faculty, Plus Two or parent identity without email verification. In testing mode the login form also shows role choices. Unselected identity defaults to student; an omitted/unmatched college defaults to GECK. Passwords and email values are not stored by test login. Students open the survey immediately. Test messages and ratings use browser cookies only, are labelled testing data, and never write to Neon or verified aggregates. Messages are limited to 500 characters and a small recent history. Log out or start another test role to clear test data. Set `COLLEGERADAR_TEST_MODE=false` and restart to restore real authentication; production defaults to real authentication unless explicitly opted into testing.


## Community suggestion box

The fourth community tab is now Suggestion box. Apply `202610250004_suggestions.sql` to enable persistent ideas and votes. Everyone can read ideas; signed-in, email-confirmed accounts can suggest and vote. Each account has one vote per idea (+1 or -1); tapping the current vote removes it and selecting the other direction changes it. Rankings use net score (upvotes minus downvotes), then total upvotes, then oldest submission, then ID for stable ties. The top 100 ideas are returned, and the UI refreshes every ten seconds. Counts are calculated from vote records rather than editable counters; voter IDs are never included in public output. Posting has a ten-second cooldown. In local testing mode, ideas and votes stay in a separate browser cookie and are cleared on logout or switching test roles.


## Restored chat interactions

Apply `202610250005_chat_interactions.sql` after the suggestion migration for live replies, reactions and polls. Each message has a keyboard-accessible top-right action menu with Reply (when allowed), Copy text and Delete for its owner. Deletion asks for confirmation. Replies reference original messages in the same space and college; the database rejects cross-conversation replies. Selecting a quote navigates to the original, loading it if it is outside the recent feed. Deleted originals become unavailable rather than keeping their text in reply snapshots.

Love, thumbs-up and laughter reactions are real per-account records, with aggregate counts and current-user state. Polls support two to four distinct choices, one changeable vote per account, and aggregate percentages. Unconfirmed or unauthorized accounts cannot interact with private college messages. The latest-message feed preserves scroll position while reading older messages and offers a Latest messages button for new activity. Emoji insertion and desktop Enter-to-send / Shift+Enter for a newline are available. Local test sessions use isolated browser storage for all of these interactions.


## Intercollege community

The second community tab is Intercollege, a shared space for student and faculty accounts across colleges (plus administrators). Apply `202610250006_intercollege.sql`. Intercollege messages are stored under `space=intercollege` with no college partition; sender college names come from the trusted profile and appear under the sender's role. Replies, reactions and polls work across colleges within this shared space. Parents, alumni, Plus Two members and guests continue using Global chat and cannot read or contribute to Intercollege. Existing historical college-private messages retain their original access policy and are not moved into the shared space. Local role testing follows the same Intercollege participation rules.

## Local administrator workspace

The localhost admin profile includes college editing, student/message moderation and Community suggestion-prompt management. The Community page also has an admin update portal. See [local admin setup and behavior](docs/local-admin.md). Local credentials and preview data are excluded from Git and deployment file traces.


### Engineering discovery exam

The free B.Tech check opens `/engineering-test`: 30 original engineering reasoning questions in 36 minutes, followed by 20 untimed project-interest prompts. Guests can complete the attempt; verified login is required only to open the report. Includes review flags, a question palette, server-enforced deadlines, Neon persistence and reload recovery. This is an exploratory pilot, not a validated assessment. See [research, scoring, privacy and verification](docs/engineering-exam.md). Run `node scripts/verify-engineering-exam.mjs` for state/scoring checks.
