# CollegeRadar research kit

Use the downloadable `dist/research-template.csv` as the field specification for one shared database. Each row is a claim, not an entire college. Duplicate programme/year rows for each branch and reporting year. Keep personal contact details and interview recordings in a separate, restricted store; never place them in the public CSV.

## First month: a proposed pilot

- Week 1: Research lead defines required questions; two researchers pilot contrasting campuses; data owner sets up IDs, forms and evidence storage. Agree on terms before collecting at scale.
- Week 2: Complete the two pilot dossiers, interview consenting students and alumni, and measure time spent per profile. Revise the template.
- Week 3: Divide the remaining eight candidates into pairs of four. Cross-review each other's evidence. Schedule campus visits geographically to reduce travel.
- Week 4: Audit completeness and publish only ready profiles. Ten is a target, not a reason to skip review; revise the schedule using pilot effort.

## Roles and handoff

Research lead/editor: sampling, definitions, conflicts, final approval and corrections. Two researchers: documents, college requests, interviews and observations; neither approves their own claims. Data/engineering owner: source register, imports, site publishing, backups and refresh reminders. Campus contributors may submit evidence but cannot publish it.

## One structured interview

Ask branch, batch and resident/commuter status without publishing identity. Explain intended use and obtain explicit quote/photo consent separately. Ask: What does a typical teaching week look like? Which labs actually work? What did you pay beyond tuition? What are hostel bathrooms, water and food like? What restrictions affect daily life? Which clubs met recently? What placement support did your branch receive? What would you want a Plus Two student to know? Ask for dated examples and supporting documents, and invite disagreement.

Use 6?10 current students across branches, years and living arrangements plus 2?3 recent alumni as an initial qualitative sample. Report its limits. Do not infer campus-wide quality from this sample.

## Evidence and publishing rules

Allowed statuses: not_collected, collecting, evidence_pending, conflicting, peer_review, verified, unavailable, stale. Verified means the claim was checked, not that the college is endorsed. Store source period separately from collection date. A reviewer records source location and confirms the exact scope of each claim. Missing values remain blank, never zero. Publish unavailability honestly, with an explanation. Block publication if essential identity/admission claims conflict.

Placement percentage = unique placed students / explicitly stated denominator ? 100. Record both eligible and total cohort where available; show separate rates when useful. Do not infer a student count from offer counts. Compare three years only when cohort definitions and scope agree. Record fixed pay versus CTC and salary sample coverage. Never invent unavailable metrics.

## Acceptance checklist

- Admission-year identity, programme scope and official admission links checked.
- Every required question answered or visibly marked unavailable; unresolved conflicts labelled.
- Numerical claims independently checked with source period, page and review date.
- Experiences clearly attributed to sample context; consent references stored privately.
- Fees have inclusions, exclusions and applicable year; placements have denominators.
- Editor approves; next review dates assigned; correction channel works before public launch.

Track required-field evidence coverage, overdue claims, correction turnaround and time per completed profile. Keep affiliation and cutoff source checks tied to the relevant admission cycle. See VISION-AND-RESEARCH.md for product strategy.
