# Student event cards

Events & posters now uses event records rather than the chat composer. Verified, active college students can publish and edit their own events. Faculty, alumni, parents, Plus Two members, guests and admins cannot create events. Admins retain access for moderation and cancellation.

Creators choose **College students only** (the default, across colleges) or **Everyone, including visitors**. The event feed, registration URL, reactions and private image route enforce the audience. A change back to students-only immediately restricts subsequent image requests. Published public events can be read without signing in; event reactions are currently hidden. Third-party registration forms control access on their own websites.

Cards include the author's name, factual college name, schedule, venue, organizer, optional entry fee, expandable description, up to three images, with matching card sizes. Event reactions are currently hidden. An optional HTTPS registration URL produces a Register here link. The button is omitted without a link, and replaced with a closed/cancelled notice when applicable.

The image carousel loops every 4 seconds, with round selectors visible on hover or keyboard focus and a modal expanded view. There are no pause/resume buttons. Keyboard focus, expanded view and reduced-motion preferences stop automatic rotation. The expanded view supports arrows and Escape. Images accept still JPEG, PNG and WebP files up to 2 MB each; the server decodes, strips metadata, resizes and re-encodes them to WebP. Storage remains private.

The time checkbox is unchecked by default. Unchecked events use date-only inputs and labels; same-day events show the date once, and events spanning dates show a date range. Checking it enables explicit start/end times. Full descriptions open in the Read more dialog; cards have no internal scrollbar.

## Database rollout

Apply repository migrations before deploying the application code. The migrations are `neon/migrations/application/202610300001_student_event_cards.sql` and `neon/migrations/application/202610310001_optional_event_time.sql`; it depends on the existing Community migrations through `202610290006_community_events.sql`. No previously applied production migration was edited. Legacy single-poster records are retained as the first image; legacy college-only audiences remain readable under their existing rules.

The final migration is tested on the expiring `verify-community-event-cards` Neon branch. Production has not been migrated or deployed by this task. Review the normal deployment process before applying migrations to the live database.

## Verification

- `npm.cmd run build`
- `node scripts/verify-community-event-policy.mjs`
- `node scripts/verify-community-event-cards.mjs verify-community-event-cards` — database permissions, image ownership/caps, restricted media, counts, registration validation and audience changes; fixtures rolled back.
- `node scripts/verify-community-event-preview.mjs` uses generated images for local upload and action checks.

Browser verification covers student creation/editing, date validation, optional registration links, non-student restrictions, audience changes, card reactions, expanded image navigation, Read more, carousel loop/pause, mobile layout and modal fit. Chrome file selection itself could not be automated because the connected extension has file URL access disabled; real uploads were exercised through the HTTP endpoint instead.


## Card action menus

The card's top-right three-dot menu gives its creator Edit and Delete. Other viewers get Register now (disabled without an available link), Save event / Unsave event, and Report event. Guests can register for public events; saving and reporting open sign-in. Creator deletion requires confirmation. Event deletion is soft deletion, removes the card and saved-list references, and blocks further edits through the app.

Saved events persist per account and can be viewed with the Saved events filter. Reports enter the existing moderation inbox, including evidence snapshots, hide/restore decisions and appeals. The card itself has no internal scrolling; full text is available in the Read more dialog.

Apply `neon/migrations/application/202610310002_event_card_actions.sql` after the optional-time migration before deploying. The targeted SQL action checks and local action checks passed; test records and schema changes were rolled back on the isolated test branch. This migration has not been applied to production. Browser interaction checks remain pending because no browser is connected.

Focused checks: `node scripts/verify-event-menu-actions.mjs verify-community-event-cards`, and `npm.cmd run build`.


## Field constraints

Titles use 5-500 characters and descriptions use 20-2,000. Organizer uses 3-120, venue 3-200, and optional entry-fee text at most 100 characters. Required text cannot be whitespace-only; organizer, venue and fee text are trimmed before storage. Validation returns field-specific errors. Dates must be valid strings, the end must follow the start, and an optional registration deadline cannot follow the start. Existing HTTPS-only registration links (at most 1,000 characters, no embedded credentials), image ownership, three-image cap and 2 MB image limits remain enforced.

Title expansion requires `202610310004_event_title_limit.sql`; the description limit is enforced on new/edited descriptions by `202610310003_event_description_limit.sql`. Existing descriptions are not truncated. Both 500/501-character title and 2,000/2,001-character description boundaries passed on an isolated database transaction. Production migrations remain unapplied.

## Automatic expiry

An event expires at its end time. Date-only events expire after the final day ends in the event's timezone. Expired events are immediately excluded by database access rules and local feeds; an open event list removes them at the deadline.

Apply `202610310005_expired_event_cleanup.sql`, then deploy the `event-cleanup` Neon Function and `community-event-expiry` schedule declared in `neon.ts`. The schedule runs every five minutes, independently of site visits, and hard-deletes up to 200 expired events per invocation. Related saved entries, reactions, image links and revision history cascade away. Report evidence is cleared while moderation decisions and appeals remain.

Unshared poster assets enter a private durable deletion queue in the same transaction. The worker deletes up to 50 stored images per run, preserving images referenced by surviving events. Failed storage deletions retry with backoff; leases allow recovery after interrupted runs. Local preview performs equivalent cleanup on feed reads and retries failed file deletions on later reads.

Verification: `node scripts/verify-event-expiry.mjs`, `node scripts/verify-event-expiry-sql.mjs verify-community-event-cards`, `npm.cmd run typecheck`, and `npm.cmd run build`. SQL fixtures and schema changes were rolled back on the isolated branch. Production migration and scheduler deployment remain pending.
