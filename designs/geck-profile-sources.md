# GEC Kozhikode profile refresh

Sources checked 17 October 2026. The active profile is `components/profile.tsx`; its structured programme, lab, fee, recruiter and media data is in `lib/geck-profile.ts`. The older `content/geck.json` is no longer rendered.

## Facts and dates

- Overview, programmes and official contact: https://www.geckkd.ac.in/ and https://www.geckkd.ac.in/ug-prgm.php
- The homepage's public Cloudflare-protected contact decodes to `office@geckkd.ac.in`. Enquiries open a Gmail draft to this address; no automatic email is sent.
- 2026–27 admission fee notice, dated 16 July 2026: https://www.geckkd.ac.in/upload/news/admission-notification.pdf (fee table on page 2). The sum of listed amounts is 27,415 rupees. This is not a recurring annual total or a request for additional payment; CEE-paid amounts, category concessions, deposits and other funds need individual interpretation by the college.
- 2025–26 placement brochure: https://www.geckkd.ac.in/upload/Placement_bro_2025.pdf. Physical PDF page 14 reports the 2024–25 placement season: average 2.8 LPA, highest 6.57 LPA, 135 students placed. The reviewed statistics do not provide branch-wise salary averages or a placement-rate denominator. Recruiter names are examples from the report, not a ranking.
- Hostel: https://www.geckkd.ac.in/hostel.php. Current rent, mess bill, availability and allocation are not verified.
- Canteen: https://www.geckkd.ac.in/canteen.php. Current menu, hours and prices are not verified.

## Official image provenance

Images in `public/assets/geck/` retain the official source imagery. Capture dates are not provided.

- `campus-wide.jpg`: https://www.geckkd.ac.in/assets/img/Slide5_oLQDWYI.jpg
- `campus-about.jpeg`: https://www.geckkd.ac.in/image/about.jpeg
- `hostel.jpeg`: https://www.geckkd.ac.in/image/college_hostel.jpeg
- `ieee.jpeg`: https://www.geckkd.ac.in/image/ieee1.jpeg, context https://www.geckkd.ac.in/ieee.php
- `nss.jpg`: https://www.geckkd.ac.in/image/nss2.jpg, context https://www.geckkd.ac.in/nss.php
- `media.png`: https://www.geckkd.ac.in/image/media.png, context https://www.geckkd.ac.in/media.php
- `brochure-p18-*.jpeg`: original embedded lab photos extracted from physical page 19 of the 2025–26 brochure. Image indices: 0 chemical, 1 geotechnical, 2 thermal, 3 research, 4 software design and development, 5 digital electronics.
- `brochure-p19-0.jpeg`: library photo; `brochure-p19-1.jpeg`: EDUSAT learning-space photo. Both from physical page 20.
- `brochure-p17-1.jpeg`: Lakshya photo from physical page 18.

## Illustrative image

Recruiter logos in `public/assets/recruiters/` are original embedded image assets extracted with their PDF transparency masks from physical page 10 of the same official placement brochure. The list contains TCS, HCLTech, Ashok Leyland, L&T, UST, Schneider Electric, Tata/Wistron and Yokogawa. No generated or redrawn logos are used. They scroll left-to-right, pause on hover/focus and become a static scrollable list for reduced-motion preferences. Logos reflect the brochure's artwork, not a claim of endorsement.

`public/assets/geck/canteen-illustrative.png` is generated, not a photograph of GECK, and is labelled on the page and in its image viewer. Generated with the built-in image generation tool. Exact prompt:

> Use case: photorealistic-natural. A representative editorial photograph for a Kerala engineering college canteen and hostel mess website section, NOT any identifiable real college. Wide landscape 3:2 composition. Sunlit modest Indian college dining hall with simple stainless-steel tables, clean serving counter, a foreground stainless steel lunch tray with Kerala rice, sambar and vegetable sides, a few casually dressed adult university students softly out of focus in the background. Realistic ordinary campus facilities, natural warm daylight, understated colors, authentic candid photography. No luxury restaurant aesthetic, no college logo, no signage, no text, no watermark. Clearly illustrative asset to be labelled in website UI.

## Reviews and FAQs

Example college/canteen reviews are explicitly fictional layout samples. User-added reviews remain unverified, in page-session state; there is no aggregate score, verification claim or remote publication. Real review collection/moderation remains deferred.

FAQs are a searchable, source-linked accordion. Missing questions go to the enquiry form. There is no generated or unsupported FAQ answer. Their final editorial and publishing workflow can be decided later.

## Validation

Production build and TypeScript passed. Browser checks covered gallery navigation/enlargement, course search, lab search/viewer, adding a preview review, FAQ search, enquiry recipient/encoded draft fields, absent faculty/support sections, image loading and mobile overflow. All downloaded/extracted image files passed format verification.

## Placement archive (checked 17 October 2026)

Added a visible source panel directly after placement figures with a PDF page anchor. Official archive https://www.geckkd.ac.in/placement.php links records for 2020?2023 at `/upload/placement_YEAR.pdf`, and an official CGPC statistics page https://sites.google.com/geckkd.ac.in/cgpc/placement-statistics headed 2023?2024. Its 2024 and 2025 archive labels point to the same page, so no separate 2025 statistics are claimed. Older PDFs list outcomes including repeat students, higher studies and other categories; no row-count based placement rates or unverified salary aggregates are shown. Recruiter citation corrected to physical PDF page 10.

## Public contact numbers

Checked 17 October 2026: official homepage lists +91 495 2383210; principal.php lists the same landline (not a separate personal number). placement.php lists Placement Officer Dr. Bindima T at 9495663242 and Training Officer Prof. Arathi Unni at 8500955168. Added role-labelled tel links and source links under Ask the college. Principal name omitted because the homepage and principal page identify different people.

## Sports and fitness

Official arts.php and more-facilities.php checked 17 October 2026: multipurpose court, 200m track with football practice space, gym and interdepartmental competitions. Ladies fitness centre availability qualified because page uses future tense. Sports photos were not downloaded: server returned HTTP 403. No replacement images claimed as actual college facilities.

## Sports gallery illustrations

Four built-in imagegen assets at `public/assets/geck/sports-{court,track,gym,team}-illustrative.png`. All cards and enlarged previews explicitly say illustration / not GECK. Official sports image and activity report downloads returned HTTP 403; these illustrations are not evidence of actual facility appearance.

Prompt prefix: Generate one landscape 3:2 editorial photograph-style illustrative image for a college website sports section.
Subjects: (court) Empty outdoor multipurpose basketball court at a generic Kerala engineering campus, green trees and tropical palms, terracotta and muted green surface, hoop, morning daylight. (track) Empty athletics track around a modest grassy football practice area at a generic Kerala engineering campus, tropical trees, overcast daylight. (gym) Modest clean college gym, benches, dumbbell racks, strength equipment, open windows and tropical greenery, no people. (team) Adult Indian college students in plain teal sports jerseys warming up on a grassy Kerala campus field, candid teamwork, afternoon daylight.
Shared constraints: Realistic modest educational setting, inviting, restrained green palette. No text, logos, watermark or identifiable real institution. Illustrative stock-style scene, not documentary photograph.

Contact format rechecked 17 October 2026: principal and office share landline 0495 2383210, now displayed and linked in domestic STD format. Placement contacts retain +91 9495663242 and +91 8500955168, matching placement.php. Landline and mobile labels distinguish the numbers. International +91 formatting is also valid for landlines, but domestic display follows the requested format.

Recruiter strip expanded to all 31 original embedded logos on physical PDF page 10, matching the user-supplied brochure screenshot. New -brochure.png assets preserve PDF alpha masks and trim transparent margins only. All use object-fit contain. Loop duration increased to 140 seconds for consistent readable scrolling speed with the longer list.

Fee period clarification: 2026-27 admission notice supplies amounts and payment modes, but no annual/semester recurrence column. UI explicitly labels admission-time collection and unconfirmed year/semester coverage, not a four-year or recurring annual total. Each row repeats source limitation; no duration inferred from other colleges.

## Admissions, travel and student support (17 October 2026)

- Eligibility: https://www.cee.kerala.gov.in/keam2026/pdf/Prospectus.pdf clauses 6.1, 6.2.2, 6.2.5(v), 6.3, physical pages 44-46. Summary includes subject fallback order, 45% threshold and 40% relaxation, minimum age, and requirement to read full conditions. No active application dates inferred from old notice.
- 2025 Phase 1 final table: https://www.cee.kerala.gov.in/keam2025/list/lastrank/p1_last_rank_final.pdf. Phase 2: https://www.cee.kerala.gov.in/keam2025/list/lastrank/last_rank_engg_p2_final.pdf. Downloaded with Windows certificate trust; extracted exact KKE rows into lib/geck-cutoffs.json. Six branches, 13 standard category columns. Null means source dash. Special quotas remain in original PDFs. Physical PDF page links are stored per row. Not described as final-round or latest-year data.
- https://www.geckkd.ac.in/transport.php lists two buses serving Kozhikode; routes and schedules unverified.
- Healthcare: 2022-23 mandatory disclosure physical page 10 mentions PTA expenses for campus doctor. Historical reference only; no current clinical availability or emergency provision claimed.
- Official anti-ragging.php, complaints.php and council.php link to committees and guidance. No safety score or blanket accessibility claim.
- Accommodation/hospital Maps searches are discovery links, not verified recommendations, prices or availability.

React review: local state drives cutoff phase/category, derived rows without effect synchronization, native labelled selects and source anchors, table headers/caption, no new fetch waterfalls or dependencies. Responsive stacked controls and cards.
