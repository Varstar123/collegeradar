# College thumbnails and galleries

Reviewed 17 December 2026. All 139 directory colleges have an individually selected image in `lib/college-photos.json`; 200 gallery photographs are available in total. The directory and college profiles consume the same registry through `lib/college-photos.ts`. This is a repository asset update, with no database writes or deployment.

Campus buildings, entrances and aerial views take preference. Official college, institutional owner and alumni sources were checked first; attributed external college galleries fill gaps where official images were inaccessible. Candidate contact sheets were visually inspected. Stock engineering imagery, unrelated campuses, architectural renders, promotional posters and result graphics were rejected. Two official campus banners were cropped to retain their photographic portion, with the original source recorded.

Pookode's dairy college uses the library photograph explicitly captioned for that college in its source gallery, rather than borrowing the neighbouring veterinary college's exterior. Kolahalamedu uses a labelled archival student group outside the college building; a suitable current exterior was not established. Thiruvananthapuram's dairy college photographs show the Kaimanam premises and carry their February 2019 archival qualification. These exceptions are visible in image captions and alt text.

## Attribution and publication rights

The registry records source pages, original image URLs where newly collected, publishers, descriptive captions and a photo review date. Existing Wikimedia photographs retain their authors, licences and capture dates. Official and third-party publication does **not** establish permission to republish: the new registry explicitly records unconfirmed reuse rights. Obtain written permission, establish a compatible licence, or replace those images with authorised originals before public publication. This work verifies source association and visual suitability, not ownership or copyright clearance.

Images remain local to the app instead of depending on remote hotlinks. Newly collected photographs are WebP up to 1440px wide, with separate thumbnails up to 640px. The app lazily loads directory thumbnails with Next.js image optimization. Existing administrator image overrides remain supported. Gallery source credits include links; keyboard controls support left/right navigation and Escape, and the existing reduced-motion treatment remains intact.

## Verification and future research

Run `node scripts/verify-campus-photos.mjs`, `npm.cmd run typecheck`, and `npm.cmd run build`. The image check verifies complete coverage, decoding, source attribution, thumbnail budgets and accidental reuse of identical photos across different colleges.

`scripts/collect-campus-photo-candidates.mjs` and `scripts/review-campus-photo-candidates.mjs` are research aids. Their downloaded candidates and contact sheets stay in the ignored `.local/campus-photo-research/` folder. Collection never changes the published registry; candidates require individual visual selection. The registry is the retained source record for selected assets.
