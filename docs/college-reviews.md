# GEC Kozhikode's focused college page

The page at `/colleges/geck` now shows three official college photographs, survey ratings, written student/alumni reviews, six B.Tech programmes and general B.Tech fee information. Location/map, official website and shortlist actions remain compact. The previous extensive placements, facilities, clubs, admissions, transport, FAQ and enquiry sections are no longer rendered. Other college pages are unchanged.

Course listing: https://www.geckkd.ac.in/ug-prgm.php

Fee source: https://www.geckkd.ac.in/upload/news/admission-notification.pdf (16 July 2026 notice, page 2). The general tuition entry is ₹6,300 and the sum of all listed charges is ₹27,415. Neither is described as an annual, semester or four-year total. Course-specific fee schedules were not available in this notice. The full table is collapsed by default; concessions, CEE payments and hostel/mess costs must be checked separately.

Survey ratings retain the existing current-enrollment verification and 12-month eligibility rules. Six useful categories appear initially; remaining categories are available on expansion when ratings exist. No scores are seeded or invented.

Written reviews are separate from numeric ratings. One public review per person per college can be created, edited or deleted. The author explicitly consents to publishing their display name and experience. Names, titles and bodies render as escaped React text. Titles have 5–100 characters; bodies have 40–2,000. A confirmation precedes deletion.

Eligible authors are verified-email student accounts linked to the college, or self-described alumni with a confirmed college-issued email mapped to that college. Alumni identity is labeled as self-described; mailbox verification is not presented as proof of graduation. Faculty, guests, admins and accounts linked to another college cannot post. Localhost test student/alumni accounts use the existing signed test-session gate and an ignored local store. Local content is not live college feedback.

Migration `202610280004_college_written_reviews.sql` adds RLS-protected storage, an authoritative eligibility trigger and a public feed returning only review content, display identity and viewer ownership. The author UUID is never exposed in the public feed. Public readers cannot access raw review rows or the private eligibility helper. Authors retain the ability to delete their own review after losing publication eligibility. Public reviews disappear when their author no longer meets the college association checks.

Verification: `node scripts/verify-college-reviews.mjs verify-college-reviews` tests actual Neon RLS, eligibility, ownership and safe feed projections with fixtures rolled back. The script requires an isolated `verify-college-*` branch.
