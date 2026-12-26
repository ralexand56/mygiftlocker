# Web clay redesign

The web app now follows the mobile theme in `apps/mobile/src/lib/theme.ts`:
porcelain cream, eucalyptus green, sea glass, sage, and peach. Shared CSS
tokens in `apps/web/app/globals.css` retain the original semantic aliases for
compatibility. Opaque layered gradients, inset bevels and warm cast shadows
replace white-outlined frosted panels. Inputs are recessed, controls raised,
and keyboard focus remains visible. Reduced motion is respected.

The landing page uses a CSS-sculpted gift composition, reused in the locker
for the next actual event. The existing responsive people grid/list, search,
sorting, calendar, person detail, settings, invitation and exchange flows use
the shared surface and control system. Picks uses light photo-first cards,
and its fixed featured-product tray still rotates, opens, collapses and
remembers being tucked. The original promo videos and brand mark remain.

This is presentation-only: no changes to Amplify, authorization, database
schema, affiliate logic, stored person colors or runtime dependencies.
The backend remains on `claude/elegant-knuth-eur0b8`; test this branch locally
with `pnpm --filter @mgl/web dev` before merging. Without Amplify outputs the
web app runs in demo mode, using local data.
