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
  automatic signing works. App Store Connect app id 6839925502 (see docs/launch/app-store.md).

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
- **Gallery** (`@mgl/core` gallery.ts): links saved from the web as a picture board. Stored in `gallery` on SelfProfile
  (and on Profile cards, synced), never inside `favorites`, so profile forms can't wipe it. Each item is `me` or
  `people`; `syncedFields` copies only `people` items, under the "favorites" share. Edited in the app (`app/gallery.tsx`);
  the website shows shared galleries on person cards. Page details come from the `linkPreview` query
  (exchange-api `linkPreview.ts`): it fetches public addresses only (DNS checked at connect time), so keep that check.
  Never show Amazon's images (`cleanGalleryImage` drops them). **Share to the app**: expo-share-intent (iOS share
  extension `com.mygiftlocker.app.share-extension`, App Group `group.com.mygiftlocker.app`; Android `text/*`). `ShareHandler.tsx`
  opens `/gallery?add=…`; `app/+native-intent.ts` swallows its `dataUrl=` hand-off link. Next: "Anyone with the link"
  (needs report/remove for App Store rule 1.2).
- **Connect by email**: `sendConnectRequest` emails a connect link (SES, capped 20/day per sender via `SendUsage`) and
  stores `toEmail` on the Invite; `myConnectRequests` lists pending ones for the caller's Cognito email (in-app inbox);
  `declineConnectRequest` sets status `declined`. Never reveal whether an address has an account.
- The section name (default "Our Picks", translated) can be overridden in /admin/picks: `SiteSetting` id `picksName`,
  one value for every language.

- **Store review account**: `play-review@mygiftlockers.com` signs in with a fixed 6-digit code (no email sent; the app
  sends `Mgl-review-<code>` as its Cognito password, see `REVIEW_EMAIL` in apps/mobile/src/lib/auth.ts). Set or
  change the code with `scripts/set-review-code.sh` (run by the owner; never commit the code). Demo data only.

## Git flow and checks

- Work on a feature branch and open a pull request **into `claude/elegant-knuth-eur0b8`** (the live branch; never
  point Amplify at `main`). GitHub Actions (`.github/workflows/ci.yml`) runs typecheck, backend typecheck, tests and the
  web build on every pull request, in demo mode. Merging deploys the site and backend: ask the owner first.
- `.github/workflows/mirror-main.yml` fast-forwards `main` to the live branch after each push. Don't push to `main`
  directly: the mirror then fails instead of overwriting it.

## Store builds and updates (EAS)

Expo project `@ralexand56/mygiftlocker`, free plan (15 builds per platform a month; updates for 1,000 monthly
active users, no overage billing). CI prepares eligible merged mobile changes for owner approval (see docs/mobile-ota.md). Ask before any EAS update or build.

- **Manual JS-only fallback** (do not duplicate a successful CI update):
  `cd apps/mobile && npx eas-cli@latest update --channel production --environment production --message "…"`.
  `runtimeVersion` uses the **fingerprint** policy, so an update only reaches builds with the same native code.
- **Native changes** (packages with native code, permissions, plugins, icons) need a store build on Expo's servers:
  `cd apps/mobile && EXPO_NO_CAPABILITY_SYNC=1 npx eas-cli@latest build --platform all --profile production --auto-submit`.
  The app `version` in app.json must be higher than the last approved one, or Apple turns the upload away (ITMS-90186).
  EAS keeps the build numbers (`appVersionSource: remote`, auto-increment), so don't bump `ios.buildNumber` or
  `android.versionCode` by hand; they're ignored. Nothing goes to store review automatically: submit sends iOS to
  **TestFlight** (internal testers get it without Apple's review) and Android to the Play **internal testing** track
  (no Google review; testers on its list get it within minutes). After testing, the owner promotes it by hand: in Play
  Console, internal → closed testing (alpha) or production, which starts Google's review; in App Store Connect, add the
  build to an external TestFlight group or to an App Store version and submit it. Never promote or submit for review
  without the owner's go-ahead.
- Cloud builds upload the Mac's `apps/mobile/amplify_outputs.json` with the code: the root `.easignore` (EAS's
  replacement for every `.gitignore`) leaves it in; it's too big for an EAS variable (4 KB cap). So start builds from
  the Mac with live outputs; `apps/mobile/scripts/eas-outputs.mjs` fails a build without them. **When a `.gitignore`
  changes, update `.easignore` to match**, and keep every key, password and `.env` rule in it. `EXPO_PUBLIC_AMAZON_TAG`
  / `_SOVRN_KEY` are EAS variables: `scripts/eas-env-sync.sh` uploads them from `.env.local`.
- **iOS builds and `eas credentials` need `EXPO_NO_CAPABILITY_SYNC=1`**: Apple refuses EAS''s attempt to turn off Sign in with
  Apple / Associated Domains on `com.mygiftlocker.app` (both left on in the portal; harmless). Capabilities are set by hand
  in the developer portal: App Groups (`group.com.mygiftlocker.app`) is on for the app and the share extension
  (`com.mygiftlocker.app.share-extension`). A new capability invalidates the profiles: rerun `eas credentials` (production → All).
- Credentials live at Expo, added by the owner with `eas credentials` (never by Claude): the Android upload key
  (`~/.mgl-keys/mygiftlockers-upload.jks`), the Play service account `play-upload@my-gift-locker.iam.gserviceaccount.com`
  (key at `~/.mgl-keys/play-upload.json`, release to testing tracks only) and an App Store Connect API key.
- Local fallback: `scripts/build-android-release.sh` (key password in Keychain item `mgl-android-upload`; never read it)
  and an Xcode archive. Those builds bump nothing, so set the numbers past EAS's (`eas build:version:get`).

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
