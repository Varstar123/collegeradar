# CET college profile

`/colleges/cet` reuses the GEC Kozhikode profile shell, navigation, heading icons, cutoff controls, ratings and review components. College identity, photos, research figures and review queries use CET (`cet`, CEE `TVE`).

Research reviewed 2 November 2026. Sources are recorded in `lib/cet-profile.ts` and each round in `lib/cet-cutoffs.json`.

- Eight full-time B.Tech branches and intakes: official CET undergraduate programme page.
- Closing ranks: CEE 2024–2026 phases 1–2. The 2024 CEE PDFs were transcribed from Brilliant Pala mirrors; the source links retain the original CEE publication URLs. 2025 data comes from the existing CEE-backed directory datasets. Category order is preserved independently for every round. Missing phases, spot allotments and categories remain missing.
- Fees: CEE government-engineering annual fee ₹8,650; ₹34,600 is an unchanged-rate projection before separate charges, not a guaranteed course total.
- NBA: college-published award dated 2 January 2026 lists seven Tier II programmes through December 2028. Electrical and Computer Engineering is not listed; no accreditation refusal or Washington Accord coverage is inferred.
- Placements: college-submitted NIRF 2026 Engineering report, four-year UG outcomes. Figures count placed students, not offers.
- Recruiters: 48 named entries and their logo files from the official CET placement portal’s public recruiter feed, checked 4 November 2026. Raw image-number and empty-name placeholders are excluded. Source URLs and retrieval date are preserved in `lib/cet-recruiters.json`. The portal supplies no hiring year; these names are not represented as confirmed current-year drives. Twelve names appear initially and remaining names expand below.
- Photos: two genuine college-published campus images, with expandable source-linked views.

Sources section contains only college, government and regulator links. No database migration is required to add CET to the existing college-scoped review system.

Validation: `node scripts/verify-cet-profile.mjs`, `node scripts/verify-geck-admissions.mjs`, `npm run typecheck`, `npm run build`. The CET verification uses in-memory review storage; it does not modify a database.
