# Selected community direction

[Editable Canva mockups](https://canva.link/oz4ztjhglo41hyv)

Preview images: `dark-collapsed.png` and `dark-expanded.png`.

Latest color revision: `site-theme-expanded.png`, generated with built-in image editing. Uses the site's green, mint, white and yellow palette with the approved expanded layout. Exact edit prompt: `site-theme-prompt.txt`.

Motion: posted messages enter with a short slide/highlight; reaction count changes bounce inside stable buttons; poll bars transition between vote totals. Sidebar resizing, composer focus, panels, emoji controls, poster hover and homepage preview interactions animate in response to user actions. Reduced-motion preferences disable these effects. There are no idle looping animations or new animation dependencies.

Dark plum shell and charcoal workspace, based on the user's supplied theme reference.

- One left rail only, no secondary channel column.
- Top toggle expands the same rail from icons to icons plus labels.
- Four spaces: Global chat, My college, Admin updates, Events & posters.
- Bottom rail contains only profile.
- Main chat supports messages, replies, emoji reactions, inline polls, attachment controls and a bottom composer.
- Admin updates remain read-only for ordinary members; college access requires verified membership.

The selected workspace is implemented at `/community` as `components/community.tsx`, linked by the main navigation. The homepage shows `components/community-preview.tsx`: a sample conversation image and an Explore community link. Sidebar icons are 20px. Messages, replies, reactions, poll creation/voting, search, event filters and sidebar expansion work in page-session state. Sample conversations are labelled. College spaces are gated and admin announcements read-only. The profile explains preview status. Shared real-time messaging, account authentication, verification and persisted event submissions still require backend integration.
