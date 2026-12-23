# First ten directory profiles

Research checked 10 November 2026. Scope is the first ten entries in the existing alphabetical CEE directory: ACE, AWH, Adi Shankara, Ahalia, Al-Ameen, Al-Azhar, Albertian (AISAT), Amal Jyothi, Baselios Mathews II and Bishop Jerome.

The editable dataset is `lib/first-ten-college-research.json`. Each profile records official website, address, programmes, source periods, fee evidence, accreditation scope, placement evidence and remaining gaps. Every section references named sources with direct URLs, publisher, document/page location where available and retrieval quality. Full documents and research-page downloads used for inspection stay in ignored `.local/research-first-ten/`.

| College | Notable evidence added | Limits retained |
| --- | --- | --- |
| ACE | 2026-27 programme/seat matrix; admission-fee instructions; 2025 on/off-campus employer records | Repeated names in placement list; no unique-graduate rate or median |
| AWH | Six programmes; quota fees; Mechanical employer records | Fee tables conflict; exact programme accreditation dates need award letter |
| Adi Shankara | Nine programmes; 2026 quota fee table; NBA award; NIRF three-year UG outcomes | No inferred recruiter list; each NBA branch retains its own scope |
| Ahalia | Six programmes; 2025-26 fees; 2026 NBA letter; 2022-25 offer tables | Offers are not unique students; historical fee schedule and missing CSE fee table |
| Al-Ameen | Seven programmes; disclosure and placement-cell evidence | Conflicting fee/seat tables; no reliable cohort placement rate |
| Al-Azhar | Eight historical B.Tech programmes; disclosure fee tables; dated recruitment notices | Conflicting fees and unusable enrolled/placed denominators; historical NBA disclosure |
| AISAT | Six programmes; 2025 prospectus fees; branch-specific NBA periods; dated employer mentions | Expired CSE/ECE periods labelled; changing placement snapshots are not final outcomes |
| Amal Jyothi | Twelve 2026-27 B.Tech programmes; linked 2026-27 fee sheet; reported 2026 offers | Internship-cum-placement offers are not unique students; logo filenames not recruiter names |
| Baselios Mathews II | Six programme names; historical fee/employer evidence | Some source content available only as indexed excerpts; current fees and NBA scope unresolved |
| Bishop Jerome | Seven engineering programmes; historical fee disclosure and engineering employers | 2023-24 fee period clearly labelled; MBA outcomes excluded |

## Images

Four Wikimedia Commons campus photographs have explicit Creative Commons share-alike licences. Attribution, licence links and capture dates render beneath each gallery and in the lightbox. AWH (2007), Adi Shankara (2012) and Bishop Jerome (2014) are explicitly archival views; Amal Jyothi is dated December 2024. No claim of present-day campus condition is made from old photographs.

`public/assets/first-ten/credits.json` records the original URL and licence for each image. Downloaded previews are resized Commons versions; their licences continue to apply to the image assets. The other six profiles retain an explicit image-permission gap. No generated campus imagery or borrowed GECK/CET photographs are used.

## Checks

- `node scripts/verify-first-ten-profiles.mjs`: complete batch coverage, source-reference integrity, programme/cutoff isolation, actual section rendering, fee conflicts, offer/student distinctions and local licensed assets.
- `node scripts/verify-cet-profile.mjs` and `node scripts/verify-cutoff-history.mjs`: existing researched pages and historical data regression checks.
- `npm.cmd run typecheck` and `npm.cmd run build`.
- `node scripts/verify-directory-profiles.mjs http://localhost:3101`: read-only production-server checks for all 139 pages, including new content and image credits, plus an invalid ID.

Research and presentation changes require no database migration. Reviews, ratings and their eligibility rules remain college-scoped. This batch is a source-backed research pass, not an assertion that every field is complete or independently audited.
