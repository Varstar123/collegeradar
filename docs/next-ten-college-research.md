# Directory research: colleges 11-20

Checked 10 November 2026. This batch follows the first ten alphabetical directory entries and covers Carmel, Christ College of Engineering, Christ Knowledge City, the KVASU dairy colleges at Kolahalamedu/Pookode/Thiruvananthapuram, Kidangoor, Muttathara, Pathanapuram and Perumon.

The editable source-backed dataset is `lib/next-ten-college-research.json`. `lib/researched-colleges.ts` combines the two batches without changing the original ten records. Each new profile uses the existing GECK/CET-style sections and college-scoped cutoff, rating and review flows. There is no database migration.

| College | Evidence added | Qualifications retained |
| --- | --- | --- |
| Carmel, Alappuzha | Four programmes and intakes, 2025 semester fee table, NBA period, named 2024-25 employer records | Published accreditation period ended; 2025 fees are historical. A similarly named Pathanamthitta campus photo was rejected. |
| Christ College of Engineering | Eight programme listings, admission fees, five named NBA claims, NIRF 2025 outcomes | VLSI is starred in source; deposit/billing scope needs confirmation. Website percentage combines employment, higher studies and entrepreneurship; its 2023-24 count differs from NIRF. |
| Christ Knowledge City | Seven programme names, 2025-26 disclosure, branch/eligibility-based yearly fees, attributed employer narrative | Current intake unresolved; historical percentage/average claims lack denominators and dates. |
| CDST Kolahalamedu | KVASU college identity, dairy programme, university course/fee source and placement support | University page is undated and fee table dates to October 2020; no campus-specific employment data. |
| CDST Pookode | Distinct dairy-college identity and university programme evidence | Not the veterinary college; internship plant names are not recruiters; historical fees only. |
| CDST Thiruvananthapuram | KVASU profile and Kaimanam functioning address | Not a KTU general engineering college; no inferred current fee or placement rate. |
| Kidangoor | Five branches, explicitly dated 2026-27 tuition, NIRF 2025 UG outcomes, 2025-26 employer records | Older fees differ; published Civil/CSE NBA period ended in June 2025. Disclosure filename is newer than its internal update date. |
| Muttathara | Five branch intakes, scanned fee order dated 30 May 2026, named placement records | Tuition excludes additional charges; older NBA disclosure is not a current award; mixed cohort employer dates are not invented. |
| Pathanapuram | Three admission-table programmes, yearly tuition, NIRF 2026 UG outcomes | Undated fee table has two approximate special-fee amounts; old department text does not establish currently admitting branches. |
| Perumon | Six full-time programmes, yearly quota tuition, NIRF UG outcomes, 2021-25 employer records | Linked `nirf2025.pdf` is internally NIRF 2026. A separate list's 150 offers mixes jobs, internships, training assistance and apprenticeships; it is not 150 employed graduates. |

## Photos

Three openly licensed Wikimedia Commons photographs were downloaded for Kidangoor (2012), Pathanapuram (2012) and Perumon (2011). They are explicitly archival. Author, capture date, licence and source links render in the gallery and lightbox. Original URLs and licence metadata are recorded in `public/assets/next-ten/credits.json`.

No image with a mismatched institution identity was used. The other seven profiles retain an explicit image gap. Raw pages and PDF inspection renders are in ignored `.local/research-next-ten/`; personal student placement-list rows are not copied into profile datasets.

## Validation

- `node scripts/verify-first-ten-profiles.mjs` now covers both batches (20 colleges): batch membership, source references, actual section rendering, cutoff isolation, historical fee periods, dairy-college identity, outcome semantics and seven licensed image assets.
- Existing CET/review and cutoff-history checks remain applicable.
- `npm.cmd run typecheck` and `npm.cmd run build`.
- `node scripts/verify-directory-profiles.mjs http://localhost:3101` performs read-only checks of all 139 routes against the production build, including research sections and image credits for both batches.

These are attributed research profiles, not a claim that all fields are complete or independently audited. Missing, stale, ambiguous and conflicting evidence remains visible.
