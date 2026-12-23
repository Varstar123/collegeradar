# Directory college pages

Every listed college opens `/colleges/<directory-id>` from its directory card or saved-college list. The 139-entry CEE directory is the initial inventory. GECK and CET keep their researched pages; other colleges use the same shared profile layout, section navigation, saving, survey ratings and written reviews.

New profiles display existing directory identity, local editorial changes and college-specific historical CEE cutoffs. The programme list is explicitly historical, not a claim of current intake or approval. Existing directory reference URLs are labelled as references, not assumed to be official college websites.

Photographs, current accreditation, fees, placements and recruiters remain clearly marked as awaiting research. No campus images, company associations, review scores or activity are copied from GECK/CET. The shared layout supports adding researched identity, photos and section content later.

Review actions resolve the requested college against the same published directory instead of limiting requests to GECK/CET. Existing verified-account, own-college, ownership and database policies continue to apply. No schema migration is needed.

Validation: `npm.cmd run typecheck`, `npm.cmd run build`, `node scripts/verify-cet-profile.mjs`, `node scripts/verify-cutoff-history.mjs`, and `node scripts/verify-directory-profiles.mjs http://localhost:3101` against a running production build. The last check makes read-only requests to all 139 pages and an unknown college ID.
