# CollegeRadar: vision, mission and launch plan

## Vision
Every student in India can choose their next step after Plus Two with clarity, confidence and equal access to trustworthy information.

## Mission
Bring college facts, student experiences, career exploration and admission guidance into one transparent platform. Start with deeply researched KTU college profiles, and grow without compromising quality.

## Positioning
“Your next chapter, clearer.” Promise thorough, sourced guidance and visible gaps rather than claiming to be the first or to know everything. Treat 50,000+ colleges as a long-term ambition, not a verified inventory. KTU is the initial scope; it does not represent every BTech institution in India or every engineering pathway in Kerala. Verify current affiliation and autonomy for each admission year.

## Launch scope
Publish 10 genuinely complete profiles before expanding. The website contains 10 research candidates, not researched profiles. Choose a mix of ownership, districts, affordability and campus settings. Verify the cohort against the current KTU/AICTE institution and programme records before confirming the launch list.

Student journey: explore interests → research branches → discover colleges → compare affordability, life and outcomes → understand historical admission cutoffs → verify requirements with official authorities.

## A small, efficient team
Start with four people: one research lead/editor, two field researchers, and one data/engineering owner. The lead owns definitions, sampling and publishing. Researchers collect documents and interviews; each cross-checks the other's work. The data owner maintains the database, cutoff imports, evidence links and freshness reminders. Use trained campus contributors to extend reach; they must not approve their own submissions.

## Repeatable collection workflow
1. Pilot two contrasting colleges first. Build a shared collection form and revise unclear questions before scaling to ten. Measure time per complete profile before promising a national schedule.
2. Build a source register from official college disclosures, programme approvals, annual reports, fee orders, placement reports and official CEE cutoff tables. Store document title, URL, page, reporting period and access date.
3. Request missing information from the college using the same structured questionnaire. Do not publish unsubstantiated promotional answers as verified fact.
4. Interview a proposed minimum of 6–10 consenting current students per college across branches, years, genders, hostel residents and commuters, plus 2–3 recent alumni. This is a qualitative starting sample, not representative proof. Record sample composition and uncertainty; obtain consent for quotes/photos and anonymise sensitive experiences.
5. Visit campus where possible. Use the same observation checklist and dated photos with permission. Record what was observed separately from what was reported.
6. A second person checks every numeric claim against evidence. Conflicting sources stay flagged until resolved. Publish the source, date and verification status beside the claim.
7. Publish only when required fields are complete or explicitly marked unavailable, sources work, interviews have consent, metrics reconcile and an editor signs off. Track missing essential information separately from optional details.
8. Refresh admission deadlines frequently during counselling, fees each cycle, placements each graduating batch, and facilities/student experiences at least each term. Mark overdue items as stale. Provide a correction form and maintain a revision log.

Suggested board: assigned → collecting → evidence pending → peer review → editorial approval → published → refresh due. One shared database and forms are enough at first; avoid collecting facts only in chat messages or free-form documents.

## Data model
Use entities for institution, campus, programme, programme-year, admission cutoff, fee component, placement cohort, facility, club/event, alumni contribution, interview, evidence and review. Keep stable IDs; separate programme from institution. Every claim needs a value/unit, applicable year, source ID, collector, reviewer, collected/reviewed date, status and next review date. Keep interview contact details private and separate from public content. Add deletion and consent controls before accepting public submissions.

Required profile sections:
- Identity: affiliation, autonomy, ownership, approvals, accreditation scope and validity.
- Academics: branches, intake, curriculum, faculty availability/qualifications, teaching experiences, labs, library, internet and classroom accessibility.
- Cost: tuition, mandatory extras, hostel, mess, deposits, transport, scholarships, refunds and estimated yearly total with assumptions.
- Living: hostel availability/allocation, occupancy, sanitation, water, curfew, visitor rules, food options, hygiene, medical support, safety, grievance routes and accessibility.
- Culture: active clubs with recent evidence, events, sports, project opportunities, student restrictions and inclusive participation. Distinguish rules from experiences.
- Outcomes: branch/year cohort size, placement eligibility definition, eligible students, unique placed students, offers, median/mean salary definitions, higher studies and evidence. Separate on/off-campus offers, domestic/international compensation and internship/PPO outcomes. Do not substitute highest package for typical outcomes.
- Context: transport, area, distance and travel assumptions, alumni paths, dated achievements and source-specific student perspectives.

Do not compute faculty-quality or campus-culture scores from a few anecdotes. Publish themes, sample size and conflicting experiences. For placement %, show the numerator and denominator; never compare percentages using different eligibility rules. Show at least three comparable years before claiming a trend, and label unavailable years rather than interpolating.

## KEAM predictor requirements
Source: https://www.cee.kerala.gov.in/keam2026/last_rank and official CEE prospectuses/notices for the relevant year. Import institution/course codes, year, round, category, seat/quota type and closing rank. Preserve raw files and row-level provenance. Manually check samples after PDF extraction; do not treat blank cells as zero. Require all relevant eligibility/quota inputs before matching. Explain rank type and category codes from the current official prospectus.

Start with transparent historical comparisons. Do not label outputs as probabilities without calibration. Backtest using held-out years, track missed matches and changes in intake/category rules, and show uncertainty. No guarantee of a seat. The prototype intentionally does not fabricate cutoffs.

## Interest and aptitude
The prototype is an interest reflection, not a validated aptitude test. Partner with a qualified assessment professional to develop or license an age/language-appropriate instrument, establish validity and fairness, and explain its limits. Never route a student into one career from a short quiz. Include degree, vocational and non-engineering pathways as coverage grows.

## Recommended sequence
First, validate the questions and comparison flow with 10–15 students and parents. Next, complete two pilot profiles and an editor-reviewed evidence template. Then complete the ten-college launch cohort and official cutoff import. Add a production database, editorial permissions, consent/corrections workflow and monitoring before public submissions. Expand only when the existing cohort meets completeness and freshness standards.

Keep admission guidance free where possible. Disclose sponsorships, prohibit payment for favourable reviews, and keep sponsored visibility separate from recommendations. Begin in English and Malayalam, prioritise mobile performance and accessible forms, and avoid mandatory accounts for browsing. Measure verified required-field coverage, stale facts, correction turnaround and whether students can answer their real questions—not just page views.
