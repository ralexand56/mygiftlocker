# Google Play listing (Android 1.1)

Package `com.mygiftlocker.app` (same as iOS bundle id). Developer account: personal ("Yourself"), trader (EU DSA),
same as the App Store. Personal accounts must run a **closed test with at least 12 testers opted in for 14 days**
before production access.

Assets in `docs/launch/google-play/` (demo data only):

| File | Use | Size |
|---|---|---|
| `icon-512.png` | App icon | 512×512 PNG, no alpha |
| `feature-graphic.jpg` | Feature graphic | 1024×500 JPEG |
| `phone-1-locker.png` … `phone-4-invite.png` | Phone screenshots | 1215×2160 (9:16, as Play requires): 1080×2160 captures padded with cream sides |

## Status
- 2026-12-14: app created in Play Console (package `com.mygiftlocker.app`, free). Default store listing saved as a
  draft (text, icon, feature graphic, 4 screenshots); category Lifestyle; contact hello@ + website.
- 2026-12-14: all App content forms done; store listing saved (AI asset declaration: don't label). Closed testing
  (Alpha) release 1 (1.1.0, versionCode 1) uploaded, all 178 countries, testers = Google Group
  `mygiftlockers-testers@googlegroups.com` (anyone can join; only the owner posts or sees members), feedback to hello@.
  16 changes sent for review. Tester links: https://groups.google.com/g/mygiftlockers-testers, then
  https://play.google.com/apps/testing/com.mygiftlocker.app (works once approved). Production access needs 12+ testers
  opted in for 14 days.
- 2026-12-17: 1.1.1 (versionCode 2) uploaded to Closed testing (Alpha) and submitted with the Data safety change
  (Contacts added). It goes to testers automatically once approved (managed publishing is off).

## Main store listing

| Field | Value |
|---|---|
| App name (≤30) | My Gift Lockers |
| Short description (≤80) | Keep everyone's sizes, birthdays and gift ideas in one place. (61) |
| App category | Lifestyle |
| Tags | Lifestyle, Shopping |
| Price | Free (no in-app purchases, no ads) |
| Contact email | hello@mygiftlockers.com |
| Website | https://www.mygiftlockers.com |
| Privacy policy | https://www.mygiftlockers.com/privacy |

**Full description (≤4000)**
> Never guess a gift size again.
>
> My Gift Lockers keeps everything you need to buy someone a gift: their clothing, shoe and ring sizes, birthdays and anniversaries, favorite things, things to avoid and wish lists.
>
> INVITE THEM TO FILL IT IN
> Send a link and people add their own sizes in a quick, playful form. They choose what you see, and their answers land right in your locker.
>
> GIFT IDEAS MADE FOR THEM
> Get AI gift ideas for each person, based on what they love, their sizes and even what to avoid. Ask for "under $50" or "something for her garden" and shop in one tap.
>
> NEVER MISS A DATE
> Reminder emails a week before birthdays and anniversaries, and three weeks before holidays, with their sizes right there. Lock in each gift once it's bought.
>
> SIZES THAT TRAVEL
> Sizes convert between the US, UK, EU, Japan, Brazil, Mexico and Colombia, so a gift ordered for someone abroad still fits.
>
> MADE FOR FAMILIES
> Keep growing kids' sizes current, with a nudge when they may be outgrown. Add private notes and photos (only you see them).
>
> OUR PICKS
> A small shelf of gifts we've given, used and would buy again.
>
> Works with mygiftlockers.com, in English, Spanish, French, Portuguese and Russian. Free.
>
> Gift ideas and picks may include affiliate store links; we may earn a commission.

## App content (Policy → App content)

- **Privacy policy:** https://www.mygiftlockers.com/privacy
- **Ads:** No, the app contains no ads. (Affiliate store links are not ads under Play's definition.)
- **Sign in details (App access):** Yes, restricted. Name "Review account", username `play-review@mygiftlockers.com`,
  password empty; the owner types the 6-digit code into the form (it's never stored in the repo). Other info:
  > Tap "Sign in", then "Continue with email" and enter play-review@mygiftlockers.com. No email is sent for this account: when asked for the 6-digit code, enter: [code]. To see the main features: tap "Add someone yourself" or "Invite someone", open a person, then "Find the perfect gift" for AI gift ideas. Account deletion: profile icon (top right) → Settings → Delete account.

  The account holds the demo people (Maya, James, Lily), added 2026-12-14. Set or change the code with
  `scripts/set-review-code.sh`.
- **Content rating (IARC questionnaire):** category "All other app types", contact hello@mygiftlockers.com.
  User content sharing: **Yes** (people exchange sizes and wishes with those they invite), not the main content, no
  nudity/violence sharing, no block/report/chat moderation, interactions limited to invited friends: **Yes**.
  Online content: **Yes** (picks and AI gift ideas). No to violence, sexuality, language, drugs, age-restricted
  products, location sharing, digital purchases, rewards/gift cards, browser, news. Result: all ages (e.g. Brazil "L").
- **Target audience:** 18 and over (the app is for adults shopping for others; kids' sizes are entered by parents).
  Not designed for children; no appeal to children declared.
- **News app:** No. **Government app:** No. **Financial features:** None. **Health:** None.
- **Data deletion:** users can delete their account in the app (Settings → Delete account) and on the website.
  Deletion URL: https://www.mygiftlockers.com/privacy (section "Keeping and deleting your data").

## Data safety

Data is encrypted in transit: **Yes**. Users can request deletion: **Yes**. No data shared with third parties
(AWS hosting and the AI gift-idea provider are service providers, which Play doesn't count as sharing).
Nothing is collected for advertising or tracking. All collected for **App functionality** (account management for
email), none optional unless noted.

| Data type | Collected | Optional | Purpose |
|---|---|---|---|
| Personal info → Name | Yes | No | App functionality, Account management |
| Personal info → Email address | Yes | No | App functionality, Account management |
| Personal info → Address | Yes | Yes (shipping address) | App functionality |
| Photos and videos → Photos | Yes | Yes (private photos of people) | App functionality |
| App activity → Other user-generated content (sizes, dates, notes, wish lists) | Yes | No | App functionality |
| App info and performance | No | | |
| Contacts (from the build with "Import birthdays") | Yes | Yes (only the people the user picks) | App functionality |
| Location, Financial, Health, Messages, Device IDs | No | | |

Timing (checked 2026-12-16): one form covers every version now distributed, closed testing included, so add Contacts
with versionCode 2 (unlike Apple, where it waits for release).

**READ_CONTACTS policy:** mandatory January 27, 2027 for apps targeting Android 17 (API 37+); we target 36. Before
raising the target: switch to the Android Contact Picker if it can return birthdays, or submit the Play Console
declaration ("Contact Management" names contacts' birthdays as an example). Play may ask for the declaration sooner.
https://support.google.com/googleplay/android-developer/answer/16935362

## Release

- Signing: Play App Signing (Google holds the app signing key). We keep an **upload key** (create when ready;
  back it up outside the repo; never commit it).
- Build: `.aab` from `apps/mobile` (`versionCode` must increase every upload).
- Track: **Closed testing** first (12+ testers, 14 days), then apply for production access.
