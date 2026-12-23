# College cutoff history

Checked 5 November 2026. The site now exposes 2024, 2025 and 2026 category-wise
CEE last ranks in every directory college's detail view, as well as GECK and CET.
The directory's course/rank filter has an explicit year selector. Admission
onboarding continues to compare its explicitly labelled 2025 data.

## Coverage

| Year | Phase 1 college/course rows | Phase 2 college/course rows | Colleges across these tables |
| --- | ---: | ---: | ---: |
| 2024 | 779 | 750 | 140 |
| 2025 | 800 | 773 | 139 |
| 2026 | 869 | 852 | 141 |

The history contains 4,823 college/course/round rows and 54 distinct course
labels. All 139 current directory colleges have at least two years of records;
138 have all three. Historical or newly listed source colleges outside the
current directory remain in the data without automatically creating listings.

Christ Knowledge City (CKC) has 2024 and 2025 records, but no 2026 row was found
in either official engineering last-rank table. Its Careers360 cutoff page was
also checked and contains 2024/2025 tables rather than verified 2026 values:
https://www.careers360.com/colleges/christ-knowledge-city-ernakulam/cut-off
No 2026 value has been inferred from those older years.

## Sources and fallbacks

The complete URLs, publisher, mirror host, and SHA-256 for each source document
are retained in `lib/college-cutoff-history.json`. Each row retains the physical
PDF page. The six inputs are:

- CEE 2024 Phase 1, retrieved from Brilliant Pala's mirror:
  https://brilliantpala.org/wp-content/uploads/2024/12/KEAM-2024-Engg-phase-1.pdf
- CEE 2024 Phase 2, retrieved from the complete 69-page CollegeDekho mirror:
  https://static.collegedekho.com/media/uploads/2024/09/12/1724214367phprrderh.pdf
- CEE 2025 Phase 1:
  https://www.cee.kerala.gov.in/keam2025/list/lastrank/p1_last_rank_final.pdf
- CEE 2025 Phase 2:
  https://www.cee.kerala.gov.in/keam2025/list/lastrank/last_rank_engg_p2_final.pdf
- CEE 2026 Phase 1:
  https://www.cee.kerala.gov.in/keam2026/list/lastrank/lastrank_p1.pdf
- CEE 2026 Phase 2:
  https://www.cee.kerala.gov.in/keam2026/list/lastrank/lastrank_engg_p2.pdf

The official 2024 URLs returned HTTP 403. Brilliant's Phase 1 copy contains
printed pages 6–71; the omitted pages precede the engineering tables. Its Phase 2
copy omits printed pages 4–8, including eight engineering rows, so the complete
CollegeDekho copy was used instead. All 742 common engineering records agree.
Recovered AI/Data Science rows are AAP, AJC, AWH, CEC, EKC, KNP, PRN and UCE. Mirror
links are visibly labelled as mirrors; the publisher remains CEE Kerala.

Shiksha's GECK SC history was reviewed as a secondary check (2024/2025/2026
Civil: 45,962 / 49,687 / 38,875; Electronics: 38,027 / 37,917 / 30,879):
https://www.shiksha.com/college/government-engineering-college-kozhikode-60447/cutoff-keam-sc
These agree with the official Phase 2 cells; no generic OBC aggregate was mapped
into the distinct EZ/MU/LA/DV/VK/BH/BX/KN/KU categories.

## Meaning and validation

- Each row is one college, one course, one year and one phase. Rank values are
  overall KEAM engineering ranks for the named allotment category.
- All 13 printed main columns are retained: SM, EZ, MU, LA, DV, VK, BH, BX, KN,
  KU, SC, ST and EW. Special quota values remain a separate `quotas` object.
- The viewer also offers FW, SD and PD. These are never substituted for caste
  or merit ranks. Other published special quota codes are preserved in the data.
- Category columns are matched by printed heading coordinates. In particular,
  the 2026 Phase 1 BH/LA/DV/VK order differs from Phase 2.
- Course aliases unify equivalent wording, while the 2024 Internet of Things
  programme remains distinct from the later IoT/Cyber Security/Blockchain course.
- An official dash remains null. It is not a zero, an estimate, or permission to
  import another category's cutoff. A programme absent from a year/round stays
  absent; newly introduced programmes do not acquire invented historical ranks.
- Existing 2025 Phase 3 derived ranks remain available in directory comparisons.
  They are maxima by allotted seat category in the final allotment list, not a
  published last-rank table. Phase 3 for 2024/2026 and college-level spot ranks
  remain unverified and are not filled from provisional or unrelated lists.

Reproduce and verify:

```powershell
python scripts/onboarding/extract-cutoff-history.py --download --check
node scripts/verify-cutoff-history.mjs
node scripts/onboarding/verify-round-cutoffs.mjs
node scripts/verify-geck-admissions.mjs
node scripts/verify-cet-profile.mjs
npm.cmd run typecheck
```

Extraction checks every named category cell, unique college/course keys and
valid ranks; it reproduces every existing 2025 Phase 2 category cell. The
regression suite also checks independent 2024 GECK mirror transcriptions,
changed category order, null isolation and minimum two-year directory coverage.
