# Mobile clay redesign
The sage / sea-glass / porcelain / peach concept is implemented on an isolated branch. No backend changes or production deployment.

- Shared native theme and tactile components; Fraunces and Nunito retained.
- Locker: next real occasion hero, single-column people list on phones, preserved wide two-pane flow, quick navigation to calendar, picks and own profile.
- Person detail: sculptural profile hero, initials and real user-selected profile color, prominent gift and edit actions, dimensional size and data tiles.
- Gift ideas: responsive card layout, real existing gift ideas and optional credited Unsplash photography, existing refine and shop actions. No mock prices or demo portraits added to live screens.
- Reanimated entrance/layout transitions and button feedback respect system reduced motion. The profile and gift screens use native route transitions; this is not an experimental shared-element morph.
- Added three new strings in all five supported locales. All existing data and privacy flows remain in place.

## Verification checklist on a full checkout
Run `pnpm install --frozen-lockfile`, `pnpm --filter @mgl/mobile typecheck`, `pnpm test`, then `pnpm dev:mobile`.
Inspect iPhone, Android, iPad and folded/unfolded Duo, light and reduced-motion settings, larger fonts and all five locales. Verify locker search/sort, invite/add, reminders, profile editing, calendar quick scroll, Picks peek and navigation, gift job loading/error/refine/hide/shop, attribution, and signed-out/demo modes.
No real model request or production mutation is required to test layout: use the existing demo flow. Native builds and full TypeScript checks still need to be performed before merging.
