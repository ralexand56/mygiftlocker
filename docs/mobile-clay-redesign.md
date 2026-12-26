# Mobile clay redesign
The sage / sea-glass / porcelain / peach concept is implemented on an isolated branch. No backend changes or production deployment.

- Shared native theme and tactile components; Fraunces and Nunito retained.
- Locker: next real occasion hero, single-column people list on phones, preserved wide two-pane flow, quick navigation to calendar, picks and own profile.
- Person detail: sculptural profile hero, initials and real user-selected profile color, prominent gift and edit actions, dimensional size and data tiles.
- Gift ideas: responsive card layout, real existing gift ideas and optional credited Unsplash photography, existing refine and shop actions. No mock prices or demo portraits added to live screens.
- Reanimated entrance/layout transitions and button feedback respect system reduced motion. The profile and gift screens use native route transitions; this is not an experimental shared-element morph.
- Added three new strings in all five supported locales. All existing data and privacy flows remain in place.

## App-wide treatment
- The remaining native routes use the same beveled porcelain surfaces, pastel-toned heroes, raised icon medallions, and warm recessed text inputs as the locker. Profile, add/edit, contact import, settings, invite and connection flows, exchange list/detail, sign-in and join are now included.
- Our Picks uses photo-first porcelain cards with evergreen shop actions; real product imagery, pricing, filtering, affiliate links and disclosures are preserved. The rotating featured-product shelf is back on compact phones, in its own fixed space above the navigation. Dismissal/tucking and wide-pane behavior are preserved.
- Modal form footers use a clay dock while retaining the keyboard-overlap calculation and unsaved-change guards. The Apple sign-in button stays black for platform branding. No new runtime dependencies, backend changes or web redesign.

## Verification checklist on a full checkout
Run `pnpm install --frozen-lockfile`, `pnpm --filter @mgl/mobile typecheck`, `pnpm test`, then `pnpm dev:mobile`.
Inspect iPhone, Android, iPad and folded/unfolded Duo, light and reduced-motion settings, larger fonts and all five locales. Verify locker search/sort, invite/add, reminders, profile editing, calendar quick scroll, Picks peek and navigation, gift job loading/error/refine/hide/shop, attribution, and signed-out/demo modes.
No real model request or production mutation is required to test layout: use the existing demo flow. Native device rendering and interaction checks still need to be performed before merging.
