# GEC Kozhikode research

Current fee correction: the [official CEE 2026 notification](https://www.cee.kerala.gov.in/keam2026/noti_view/87/Upload1), page 5, lists INR 8,650 per annum for government engineering colleges; page 10 identifies KKE as Government Engineering College Kozhikode. This supersedes the mixed third-party INR 34,600–37,210 course-fee range previously shown. The page now leads with INR 8,650/year. INR 34,600 is only a four-year projection at an unchanged annual rate, excluding additional charges, not confirmed tuition or an all-inclusive course total. The college admission notice separately lists INR 6,300 as its tuition component.

Reviewed 31 October 2026. The page at `/colleges/geck` uses KEAM engineering admissions only, college code KKE. The source-backed dataset is in `lib/geck-admissions.ts`. Static research sections render on the server; the small cutoff selector is interactive. Existing survey ratings and written reviews remain connected to their existing stores.

## Evidence and limits

- CEE final last-rank tables for 2025 and 2026, phases 1–2: branch/category closing ranks. Source PDF links are stored per round. The 2026 first-phase category order differs; each round has an explicit mapping. Source dashes and missing branch rows are null, never zero. Phase 3 and spot allotment remain visible as Data not found. The 2024 last-reported round now has separately labeled secondary-source General–Home State figures from Shiksha. Opening ranks are omitted.
- The 2026 phase 2 source includes Electrical and Computer Engineering. Earlier reviewed rounds do not; the course list now includes that programme without projecting it into earlier years.
- [Admission notice 2026–27](https://www.geckkd.ac.in/upload/news/admission-notification.pdf), page 2: admission charges. The tuition billing period is unspecified, so no four-year tuition total is inferred from the notice. Shiksha’s 2026 fee page supplies a separate estimated four-year course fee of INR 34,600; it may include non-tuition components and is not a quota-specific order.
- [Mandatory disclosure 2024–25](https://www.geckkd.ac.in/upload/mandatory%20discosure%202024_25.pdf), pages 11–13: management admissions marked not applicable. This dated evidence is distinguished from missing current NRI fees and fee orders.
- [NIRF 2025 Engineering submission](https://www.geckkd.ac.in/upload/nirf/NIRF_2025_Engineering.pdf), page 1: UG graduating years 2021–22, 2022–23 and 2023–24, graduates, students placed, median salary and higher studies. College-submitted data is not labeled independently audited. No branch-by-role split is inferred; that section has been removed at the user’s request.
- [Placement brochure 2025–26](https://www.geckkd.ac.in/upload/Placement_bro_2025.pdf): historical recruiter names/logos. These do not establish a current drive or discipline-specific role.
- NBA letters [6 December 2023](https://www.geckkd.ac.in/upload/nba_11_12_2023.pdf) and [22 February 2023](https://www.geckkd.ac.in/upload/NBA_2023.pdf), page 1, visually inspected: AE, CH, CE and ME valid through 30 June 2026; EC through 30 June 2025, all Tier II. Current renewal could not be verified. NBA registry returned 403. The college’s generic accreditation statement is not used as evidence of current validity.
- [NBA international recognition](https://www.nbaind.org/Accreditation/InternationalRecognition): Washington Accord coverage requires qualifying Tier I programmes and applicable graduation dates; Tier II awards do not establish it.
- No institutional ranking panel is included in the revised requested layout. Participation and DCS submission are not ranks.

Missing means not found in the sources reviewed, not proof that no such information exists. No live scraping is required to display the page; future updates must retain source years and verify changed values.

## Verification

`node scripts/verify-geck-admissions.mjs` checks category mapping, missing values, rendered sections and logo files. Run `npm.cmd run typecheck` and `npm.cmd run build`. Existing college detail browser tests were updated for the new sections. No browser was connected during implementation, so interactive visual and mobile checks remain pending. No database migration or data mutation is needed.

## Revised page order

The seven navbar anchors match the page order: admissions (KEAM cutoffs, courses and NBA together), fees and quotas, placements, recruiters, survey ratings, written reviews, and sources. Core-versus-IT and other-cost panels are removed. General placement outcomes remain. Fee details and quota information share one section.

Secondary sources checked: [Shiksha fees](https://www.shiksha.com/college/government-engineering-college-kozhikode-60447/fees), [Shiksha KEAM cutoffs](https://www.shiksha.com/college/government-engineering-college-kozhikode-60447/cutoff), and Careers360. Shiksha's 2024 last-round figures (General–Home State) cover AE 11712, CH 7778, EC 5044, ME 10842 and CSD 8853. Civil and Electrical/Computer figures were not visible in the retrieved table, so remain missing. No numbered phase or spot label is inferred. Generic accreditation claims without validity dates do not replace dated NBA awards. Current quota orders, NRI fees and spot cutoff values remain unconfirmed.

The focused render check now compares navbar anchors against actual section order and checks that removed panels stay absent. Browser visual checks remain pending because no browser is connected.

## Headings, fee range and review counts

Large left-aligned uppercase headings use one shared component. Minimal flat 2D section illustrations were generated in Canva and are stored locally at `public/assets/geck/section-illustrations.png`; their media link is https://www.canva.com/M/MAHZkdOkNQw. Green denotes admissions/sources, amber fees/ratings, blue placements and coral recruiters/reviews. Subsections use consistent SVG line icons. Hover movement is disabled for reduced motion.

The fee summary now shows a reported four-year B.Tech course-fee range of INR 34,600 to INR 37,210. The lower figure is Shiksha's B.Tech estimate; the upper is Collegedunia's Chemical Engineering total-fee listing. The sources differ in components and course coverage; this is an indicative range, not a guaranteed tuition or all-inclusive total. The official admission charge breakdown is collapsed below it.

Apply `202610310006_college_review_counts.sql` for complete production review totals, student counts and alumni counts. It uses the public feed's eligibility and moderation filters independently of pagination and exposes no author identity. Without the migration the page continues showing reviews and labels the count unavailable. Local preview counts visible stored reviews directly. Publication/deletion refresh the count through the existing page refresh.

Verification: `node scripts/verify-college-review-counts.mjs verify-community-event-cards` passed in an isolated transaction with more than one feed page, hidden/unverified authors, separate student/alumni counts and deletion. All schema and fixtures rolled back. Production migration remains pending.

## Current refinement

Programmes and historical NBA details now use native expandable disclosures below the visible cutoff filters. Their line icons and medium heading sizes are retained. Reservation category names appear with their codes. Round options clearly mark unavailable data and year changes select an available numbered phase when needed; spot allotment is always separate.

The Shiksha-only 2024 record has been removed. CEE's final phase-two PDF (`https://www.cee.kerala.gov.in/keam2024/list/lastrank/lastrank_p2.pdf`) now supplies AE, CH, CSD, EC and ME, including verified reservation categories. Civil's final row was not retrieved; the provisional row is deliberately not substituted. The direct PDF endpoint returned 403, so these figures were checked against indexed content from the official CEE PDF. No third-party cutoff source remains in the rendered page.

Source links now include publisher type and a document year when identifiable. Placement columns use shorter labels while a note defines graduates, students placed and annual median pay. Active navigation follows the section being viewed and scrolls only its horizontal strip to keep the active item visible; keyboard focus and reduced-motion handling are preserved.

Focused data/render checks, navigation selection checks, type checks and production build passed. Browser inventory still had no connected browser; mobile screenshots, disclosure clicks and scroll interaction remain unverified. The existing mobile tests were updated for these interactions but were not run.

## Brilliant Pala archive check for GECK

Brilliant Pala's engineering archive was checked specifically for college code KKE. Its 2024 phase-one and phase-two downloads reproduce CEE-published last-rank tables, without provisional wording in their headers. Downloaded PDF SHA-256 hashes, mirror URLs, row page positions and transcribed categories are recorded in `geck-2024-cutoff-provenance.json`.

Added all six 2024 phase-one B.Tech branch rows, including category ranks, and the missing 2024 phase-two Civil row (SM 13207). The six-branch phase-two extraction agrees with the five previously verified rows. Dashes remain null; no spot or phase-three values are inferred. Public cutoff source links and the SOURCES section remain official CEE/government/college/regulator links. The reviewed Brilliant archive lists years through 2024; no verified newer missing-round or spot figures were found there.

The focused dataset/render verification and TypeScript checks passed after import. No database changes were required.
