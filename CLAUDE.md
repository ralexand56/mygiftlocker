# My Gift Lockers: notes for Claude

Monorepo (pnpm + Turborepo): `apps/web` (Next.js 16), `apps/mobile` (Expo SDK 58),
`packages/core` (shared logic), `packages/brand`, `amplify/` (AWS Amplify Gen 2).
Product name is **My Gift Lockers** (plural, matching mygiftlockers.com; not "My Gift Locker"). See README.md and docs/.

## Owner's dev machine (verified 2026-11-23)

- MacBook Air (Apple silicon, arm64), macOS, zsh, Homebrew at `/opt/homebrew`
- **Xcode 27.2** (build 27B52), iOS simulator runtime **iOS 26.5**
- **In Xcode 27 the Simulator app is called "Device Hub"** (bundle id `com.apple.dt.Devices`).
  There is no "Simulator" app. To open it: Xcode → Open Developer Tool → Device Hub,
  or `open -b com.apple.dt.Devices`. Never tell the user to `open -a Simulator`.
- Simulators: iPhone 17 Pro (default), iPhone 17 / 17 Pro Max / 17e / Air / 18 Pro, iPad Pro M5, iPad Air M4, iPad mini A17 Pro
- Node 24, pnpm 11, CocoaPods 1.16 (set `LANG=en_US.UTF-8` before pod commands), gh, aws CLI
- Repo clone on the Mac: `~/Projects/mygiftlocker`
- Apple Developer Program: **Individual**, Team ID **K8F4DVG4VD** (renews 2027-11-27). Xcode is signed in;
  automatic signing works. App Store Connect app id 6839925502 (see docs/launch/app-store.md). Bump `ios.buildNumber`
  in app.json for every upload.

## iOS build

```bash
cd apps/mobile && pnpm ios --device "iPhone 17 Pro"
```

- Pass `--device` with a simulator name, or Expo may pick a connected physical iPhone and fail on signing.
- `ios/` is generated (Continuous Native Generation) and git-ignored. Change native config
  in `app.json`, then `npx expo prebuild --platform ios --clean`.
- Do **not** add `ios.associatedDomains` (universal links) or Sign in with Apple entitlements
  until a signing team exists: either forces code signing even for simulator builds.
- `Link.AppleZoom` children must receive a flat style object (`StyleSheet.flatten`), not an array.
- The native large title doesn't render with the custom font on iOS 26; screens use in-page headings.
- `amplify_outputs.json` in `apps/mobile` works like the web's (git-ignored; `{}` = demo data). Create it with
  `npx ampx generate outputs --app-id dfqe2wyg1hcqx --branch claude/elegant-knuth-eur0b8 --out-dir apps/mobile`.
- Start Metro with `npx expo start` (never `CI=1`: CI mode turns off file watching and the app keeps an old bundle).
- Icons: `Icon` (components/ui.tsx) takes SF Symbol names; Android draws the Material Symbol from `src/lib/icons.ts`.
  Add a line there for every new SF Symbol, or the icon is blank on Android.
- Hermes has Intl.NumberFormat/DateTimeFormat/Collator but **no PluralRules, ListFormat, Locale or DisplayNames**.
  `@mgl/core` has built-in plural rules for our 5 languages; don't add code that needs the missing ones.

## iPhone Duo (foldable) and adaptive layout

- Simulator "iPhone Duo" needs the **iOS 27.1** runtime (installed). It has two displays:
  folded cover screen **466 × 678 pt** with an **84 pt camera/status strip down the right edge** (reported as
  `insets.right`), and the unfolded inner screen **951 × 669 pt in its natural landscape orientation** (book fold:
  the crease runs top to bottom down the middle; 669 × 951 only if turned to portrait).
- Hinge angle comes from iOS 27.1's UIHingeInteraction via the local module `apps/mobile/modules/hinge`.
- Screenshots need a display: `xcrun simctl io "iPhone Duo" screenshot --display=1 out.png` (1 = cover, 3 = inner).
  There's no CLI to fold/unfold; use Device Hub.
- Layout follows the window, not the model (`src/lib/layout.ts`): usable width = window − side insets;
  **≥ 600 pt → list + detail panes** (unfolded Duo, iPad); height < 760 → compact heroes (folded Duo).
  The root layout pads side insets; **modal screens must apply them themselves** (use `components/Sheet.tsx`).
- Opening `mygiftlocker://…` from simctl shows an "Open in…?" prompt; `com.mygiftlocker.app://<route>` doesn't
  once the app is running.

## Shared packages

- `@mgl/messages`: UI text in all 5 languages, used by the website (next-intl) and the app (`useT` in `src/lib/i18n.ts`).
- `@mgl/data`: Amplify Data calls shared with the app. The website still uses its own `apps/web/lib/*`
  until after the Dec 8 launch; then switch it over.

## Picks and connect requests

- **Picks** (`Pick` model, `@mgl/core` picks.ts): products the owner showcases. Public read (API key); only the
  Cognito group **admins** can write. Edited at `/admin/picks` (English only). Shown as the peek shelf on the locker
  (web `components/picks/Picks.tsx`, app `components/Picks.tsx`), the `/picks` page / `app/picks.tsx`, and
  "Picks for <name>" on person cards (`picksFor` matches tags to their favorites; picks tagged "kids"/"children"/"baby" show only on children's cards). Links get affiliate tags at display
  time (`pickShopUrl`). Photos: upload to storage `picks/` (public read) or an https URL; never copy Amazon's photos.
- **Import birthdays** (app only): `app/person/import.tsx`, `lib/contacts.ts`, matching in `@mgl/core` contacts.ts. Contacts
  are read and matched on the phone; only picked people are saved. Read-only: `WRITE_CONTACTS` is blocked in app.json.
  Uses `expo-contacts/legacy` because the new API fails the whole list on one malformed Android date.
- **Ask for sizes and wishes** (`@mgl/core` askDetails.ts; `AskDetails.tsx` in web and app; step after the import): an
  Invite with `targetProfileId` and no `purpose`. The first answer fills in that card (`fillCard` in exchange-api); later
  answers on the same link add a new card, never overwrite. One person at a time and sent by the owner: App Store rule
  5.1.2 bans messaging contacts in bulk, so don't add "ask everyone".
- **Reminders on the phone** (app only): local notifications, no push server or keys (`enableRemoteNotifications: false`).
  `planPhoneReminders` in `@mgl/core` uses the email lead times; `lib/reminders.ts` replaces the whole plan whenever the
  locker loads or changes (max 60: iOS allows 64). On/off is per phone. They show on locked screens: never add sizes,
  wishes or notes to them.
- **Connect by email**: `sendConnectRequest` emails a connect link (SES, capped 20/day per sender via `SendUsage`) and
  stores `toEmail` on the Invite; `myConnectRequests` lists pending ones for the caller's Cognito email (in-app inbox);
  `declineConnectRequest` sets status `declined`. Never reveal whether an address has an account.
- The section name (default "Our Picks", translated) can be overridden in /admin/picks: `SiteSetting` id `picksName`,
  one value for every language.

- **Store review account**: `play-review@mygiftlockers.com` signs in with a fixed 6-digit code (no email sent; the app
  sends `Mgl-review-<code>` as its Cognito password, see `REVIEW_EMAIL` in apps/mobile/src/lib/auth.ts). Set or
  change the code with `scripts/set-review-code.sh` (run by the owner; never commit the code). Demo data only.

- **Android release**: the owner runs `scripts/make-upload-key.sh` once (key at `~/.mgl-keys/mygiftlockers-upload.jks`,
  password in macOS Keychain item `mgl-android-upload`) and `scripts/build-android-release.sh` for each `.aab`
  (`apps/mobile/plugins/withUploadSigning.js` wires the key into Gradle). Bump `android.versionCode` in app.json for every
  upload. Never read the key password or put it in a file.

- **Over-the-air updates (EAS Update):** Expo project `@ralexand56/mygiftlocker` (free plan: 1,000 monthly active
  users, no overage billing). Builds are still made locally; app.json sets the `production` channel in
  `updates.requestHeaders` and `runtimeVersion` uses the **fingerprint** policy, so an update only reaches builds with
  the same native code. JS-only changes: `cd apps/mobile && npx eas-cli@latest update --channel production --message "…"`
  (ask before publishing: it reaches testers' phones). Native changes (packages with native code, permissions,
  plugins, icons) still need a new store build. Bundles use the local `amplify_outputs.json`, so keep it pointing at
  the live backend.

## Backend

- AWS Amplify Gen 2 in `amplify/`; deployed by Amplify Hosting via `amplify.yml` (backend + site).
- Backend deps live in the root `package.json`; `amplify/` is not a workspace package.
- `apps/web/amplify_outputs.json` decides the mode: real outputs = live backend, `{}` = demo mode
  (local storage). It's git-ignored and auto-created as `{}` by `scripts/ensure-outputs.mjs`.
- Participants never sign in: link-holder operations go through `amplify/functions/exchange-api`,
  which validates the token in the link. Keep all participant-visible data behind that function.
- Typecheck the backend with `pnpm typecheck:backend`.

## Checks before calling work done

```bash
pnpm typecheck && pnpm typecheck:backend && pnpm test && pnpm --filter @mgl/web build
```
