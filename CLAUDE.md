# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repo layout

This directory is the Expo app and the git repository. The design docs live in
`docs/` **inside the repo, deliberately** — they used to sit in the parent
workspace folder, which was not version-controlled, and they drifted badly out
of step with the code as a result (the tier ladder was renamed in the code and
in two of three docs). Docs and code now travel together and are reviewed in
the same commit. Do not move them back out.

- `docs/SPEC.md` — what to build: one-sentence pitch, phased build plan, Phase 1 screen list, explicit out-of-scope list. Read this first for any product/feature question.
- `docs/PRODUCT-NOTES.md` — why: gamification rationale, anti-cheat plan, locked decisions, open questions. Companion to `docs/SPEC.md` — read both before making product judgment calls.
- `docs/BRAND.md` — how it should look and feel and pay for itself: design-language
  audit against the health-app category, the colour palette (with the contrast and
  colour-blindness figures that justify it), app name, logo, and monetisation.
  Read before any visual, naming or pricing change.
- `docs/app-roadmap.md` — general guide on shipping this app to the iOS/Android stores (tooling, EAS builds, store requirements). Not app-specific logic.
- `scripts/simulate.ts` — runs a year of scoring for four user archetypes through the real functions. `npm run simulate`.

**StepRank in one sentence**: a gamified fitness app where people compete on step-count leaderboards within their geographic area (pincode), earning streaks, badges, and rewards for consistency as much as raw volume.

**Current phase**: Phase 1 — UI/UX only, entirely mock data, no backend, no accounts, no real watch sync (see docs/SPEC.md's phase breakdown). Don't add real auth, network calls, or backend integration unless explicitly asked — it's out of scope until Phase 2.

**Named exception**: Google Drive backup/restore (`src/lib/googleDrive.ts`) was explicitly requested and is real, not mocked — it does make network calls. It's deliberately narrow: OAuth to the user's own Drive with `drive.file` scope (the app can only see files it created), backing up only `UserProfile` (the one thing that's actually persisted), on native platforms only. This is not a precedent for adding other backend features unprompted — it's user-owned storage, not "our backend." Requires a one-time EAS development build to work (Google no longer allows sign-in from Expo Go); see `GOOGLE_DRIVE_SETUP.md`.

## Commands

All commands run from the repo root:

```
npm run web       # start Expo dev server, web target
npm run ios       # start Expo dev server, iOS simulator
npm run android   # start Expo dev server, Android emulator/device
npm start         # start Expo dev server, pick platform interactively
```

There is no lint or test script. To typecheck: `npx tsc --noEmit`. There is no
test suite, but `npm run simulate` asserts the scoring invariants and is the
closest thing to one — run it after touching any scoring constant.

## Before writing any Expo code

`AGENTS.md` (imported by `CLAUDE.md` via `@AGENTS.md`) flags that Expo has changed significantly from older training data: **read the versioned docs at https://docs.expo.dev/versions/v57.0.0/ before writing Expo-specific code.** This project pins Expo ~57 / React Native 0.86 / React 19.2 — don't assume APIs from older Expo/RN versions still apply.

## Architecture

### Navigation (`src/navigation/`)

Nested React Navigation stacks, typed via `src/navigation/types.ts`:

- `RootNavigator` — switches between `Onboarding` and `Main` based on whether `AppContext` has a loaded `profile`. This is the only gate on onboarding; there's no separate auth state.
- `MainTabs` — bottom tabs, in order: `Today`, `Session`, **`Leaderboard`** (centre — it's the showcase, keep it there), `Clan`, `ProfileStack`.
- `BadgesNavigator` / `ProfileNavigator` — native stacks nested inside their respective tabs (list → detail, home → settings).

When adding a screen, add its param type to `src/navigation/types.ts` first, then wire it into the relevant stack/tab navigator.

### State (`src/context/AppContext.tsx`)

Single React Context (`AppProvider`/`useApp`) holds the only piece of persisted state in the app: `UserProfile`. It's persisted under key `steprank.profile.v1` via `src/lib/secureStorage.ts` — Keychain/Keystore on iOS/Android (via `expo-secure-store`), AsyncStorage fallback on web. A one-time migration on load picks up profiles saved by older builds that used plain `AsyncStorage` directly. A `null` profile means onboarding hasn't been completed — this is what `RootNavigator` checks. Everything else (leaderboards, badges, streaks, league info) is *not* in context — it's static/generated mock data imported directly by screens.

### Google Drive backup (`src/lib/googleDrive.ts`)

Optional, native-only, user-initiated from Settings → Backup & sync. OAuth (PKCE, via `expo-auth-session`) to the user's own Google Drive, scoped to `drive.file` only. Backs up/restores the `UserProfile` JSON as a single visible file (`steprank-backup.json`) in the user's Drive — not the hidden `appDataFolder`, so the user can see what's stored. Tokens live in `secureStorage`, never in plain AsyncStorage. Needs real OAuth client IDs (currently blank placeholders) and an EAS development build before it does anything — see `GOOGLE_DRIVE_SETUP.md`.

### Scoring: one currency, one economy (`src/data/scoring.ts`)

**`src/data/scoring.ts` is the single source of truth** for day, month and year. Nothing else may define a pillar weight, point budget, cap or multiplier.

**Health Points = Heart + Mind + Soul** is the app's only currency — no XP, no second score. Same points, three windows: the month drives leaderboards and resets on the 1st; the year drives the tier and resets 1 January; lifetime is kept in the device ledger. `communityHealth()` sums a clan's members and ranks on per-member average, since clans cap at 50.

```
DAY    heart = min(140, 70 x steps/target)   linear, never decays
       mind  = 0-20  bedtime consistency, never duration
       soul  = 0-10  in-app meal photos, 5 each
       day   = min(dailyCap 150, heart + mind + soul)

MONTH  (sum of days x consistency multiplier) + activity + badge + clan bonuses
YEAR   sum of months -> tier
```

**Tiers are the only progression system** (`src/data/tiers.ts`): Rookie / Regular / Rare / Epic / Mythic, at 0 / 8,000 / 18,000 / 45,000 / 90,000 year HP. No leagues, divisions, numbered levels or promotion zones. Thresholds are identical across age bands on purpose; don't make them age-specific.

**Thresholds are derived, not guessed.** `npm run simulate` runs a year for four archetypes through the real scoring functions and prints where each lands (Casual→Rare, Committed→Epic, Athlete and Professional→Mythic). Re-run it after changing any scoring constant — it also asserts the invariants below.

`ageTargets.ts` holds the ideal-day algorithm. Key invariants — don't break these without reading docs/PRODUCT-NOTES.md:

- **A perfect day is 100 points in every age band.** Age changes the target, never what a good day is worth. Scoring raw volume instead makes older users uncompetitive and the bands cosmetic.
- **More movement NEVER scores less.** Heart is linear and monotonic. There used to be an inverted-U that decayed past 1.25x target; it meant a 40k/day professional scored below a 12k/day office worker, and the `personalisedTarget()` written to rescue athletes capped at 1.46x the age baseline so it never actually did. Both are gone. The simulation asserts monotonicity — if you reintroduce a decay curve, that check fails.
- **The daily cap is the only bound, and it is load-bearing twice.** `dailyTargetFor().dailyCap` (1.5x a perfect day = 150) stops unlimited volume paying unlimited points AND removes the payoff for spoofing — a faked 100k-step day is worth exactly the same as a real 15k one. Removing it removes an anti-fraud control, not just a fitness one.
- **Heart alone can't fill a day** (`HEART_CAP` 140 of a 150 cap), so Mind and Soul stay worth chasing and the three-pillar design isn't decorative.
- **The multiplier applies to earned days only, never to bonuses** — otherwise a 2x month turns the 600 activity ceiling into 1,200 and the ceiling stops meaning anything.
- **BMI only ever lowers a step target, never raises one, and is never displayed.** No BMI number, category, or judgment reaches the UI. Fitness-app tracking is linked to disordered eating; our gamification is the implicated mechanism.
- **Sleep is scored on consistency, never duration**, at every age. The hour ranges are guidance text only.
- **`MIN_SIGNUP_AGE = 18`.** The 10-17 band is modelled but blocked — India's DPDP Act requires verifiable parental consent for under-18s and bans tracking/profiling of children. Changing the constant alone is a compliance problem, not a feature flag.

### Mock data (`src/data/mockData.ts`)

The sole data source for Phase 1 — there is no API layer. Leaderboards are generated deterministically (seeded `mulberry32` PRNG) so data is stable across reloads within a run but not persisted.

Key exports: `ZONE_PEOPLE` / `zonePeopleByBand()` (individual boards), `ALL_CLANS`, `MY_CLAN` / `MY_CLAN_MEMBERS`, `EVENTS`, `STREAK`, `LIFETIME_STATS`, `MONTH_HISTORY`, `PERSONAL_RECORDS`, `statsFor()`, `monthMomentum()`.

**Everything derived stays derived.** `MONTH_HISTORY` is generated by running `MONTH_SHAPE` through the real `scoreDay`/`scoreMonth`, and `YEAR_HP`, `MONTH_HP`, `LIFETIME_HP`, `MY_HEALTH`, `MY_TIER`, `PERSONAL_RECORDS` and `RANGE_STATS.month.deltaPct` all fall out of it. Every one of those was a hand-typed literal at some point and every one of them contradicted something else on screen — a leaderboard reading 660 HP beside a Today footer reading 2,164, a "best month" record of 1,840 above a chart showing 5,198, an all-time total larger than the year on an account that was months old. If you need a new figure, derive it here; don't type it.

> This section was itself stale until recently — it listed `IMPROVEMENT_BOARD`, `percentileFor()`, `LEAGUE_LEADERBOARDS`, `AREA_LEADERBOARDS` and `LEAGUE_INFO` as key exports, none of which exist anywhere in `src/`. They were left behind by the leagues→tiers rewrite. This file is loaded into context every session, so a wrong claim here is worse than no claim.

When generating mock leaderboard entries, keep the user mid-pack, not top-ranked — docs/SPEC.md calls this out explicitly: designing against fake data where the user is #1 hides the retention problem the whole gamification design (leagues, improvement board, percentile framing) exists to solve.

### Theme & shared UI (`src/theme/theme.ts`, `src/components/ui.tsx`)

Three palettes chosen by the clock (`src/theme/palettes.ts`, `useTheme()`), plus flat exported objects: `colors`, `spacing`, `radii`, `typography`. `colors` is a legacy re-export of the NIGHT palette for screens not yet on the hook — new code should not import it.

**The palette is asserted, not chosen by taste — `npm run palette` (`scripts/palette-check.ts`).** Run it after touching any value in `palettes.ts`. It enforces WCAG AA against both `surface` and `bg`, keeps heart/soul/mind ≥ 20 ΔE00 apart under simulated deuteranopia and protanopia, and keeps the five `RARITY` steps apart. Soul is marigold rather than green because red-vs-green is the axis dichromats lose: the old `#FF3D71` heart and `#4ADE80` soul were 12.1 ΔE apart under deuteranopia, i.e. one colour for ~8% of men, on bars where colour was the only encoding. `heart`, `danger` and `demotion` used to be the same hex. **`electric` and `hype` are not decorative** — with `primary`, `mind` and `gold` they are the badge rarity ladder, drawn label-free in `BadgeGrid`; collapsing them makes Regular and Rare identical.

- **Meal photos use the camera, never the library** (`src/lib/mealCamera.ts`, `expo-image-picker`): the in-app capture IS the verification (`MealPost.verification.inAppCapture`), and a library picker would let any saved image earn points. Permission is asked during **onboarding**, not at the first meal — it is part of what the product is, and asking mid-task turns an explanation into an interruption. Refusing costs Soul Points and nothing else. Nothing reads or classifies the photo; every meal is worth the same.

**Soul has TWO tokens: `soul` (vivid, for rings/fills/large numerals) and `soulInk` (>=4.5:1, for small text via `pillarInk()`).** Yellow is the one hue that cannot be both bright and text-legible on white — the 3:1 floor caps ANY hue near 0.27 luminance, which is a gold-brown, and two attempts at a single token shipped exactly that. `soul` is therefore the one deliberate exemption in `palette-check.ts`, safe only because a ring's value is its arc length and its identity is the 🥗 glyph; if either stops being true the exemption goes too.

**Pillar colour comes from `useTheme()`, never from `POINTS`.** `PointMeta` deliberately has no `color` field: it used to, ~25 screens read it, and it meant the clock-driven palettes never reached any pillar-coloured element — the night green for Soul was painted on the DAY palette's white card at about 1.8:1. `Palette` is keyed `heart`/`soul`/`mind` to match `PointKind`, so `c[kind]` is the colour. See docs/BRAND.md for the full rationale. Screens compose shared primitives from `ui.tsx` (`ScreenContainer`, `Card`, `SectionTitle`, `ProgressBar`, `Avatar`, `SegmentedControl`, `Pill`) rather than styling raw `View`/`Text` — follow this pattern for new screens rather than hand-rolling layout primitives.

### Types (`src/types/index.ts`)

Central domain types (`UserProfile`, `StreakInfo`, `MonthHistoryEntry`, `BadgeDef`, `Friend`, etc.) used across mock data, context, and screens. Update here first when changing the data shape.

**Three domain types deliberately live elsewhere**, so don't go looking for them here: `Community` and `CommunityMember` are in `src/data/community.ts` alongside the permission rules that operate on them, and `ClanEvent` is in `src/data/mockData.ts`. `EventAudience` (`community.ts`) is the single definition of an event's audience — `ClanEvent.openTo` used to re-declare that union inline, which let it drift from the `canCheckIn()` that authorises against it.

## Product mechanics worth knowing when touching gamification screens

These are defined in detail in docs/SPEC.md / docs/PRODUCT-NOTES.md — summarized because they affect how screens should behave:

- **Tiers**: Rookie → Regular → Rare → Epic → Mythic on year-to-date HP; shown on every leaderboard row. The only ladder. Shares its vocabulary with badge rarity on purpose.
- **Clans** (`src/data/community.ts`) — circles are deleted; the clan is the only group. Types still say `Community`, the UI says Clan via `CLAN_WORD`. Exactly one per person, bound to one pincode, 50-member cap, 14-day switch cooldown. Roles: **owner** (creator, unremovable, sole appointer of admins) → **admin** (invite, remove members, create events; deliberately cannot remove other admins) → **member**. Events carry `openTo: 'community' | 'nearby'` — that replaced the old alliance handshake. Exactly one `ALL_CLANS` entry has `isMine`.

**Clan Points are cumulative**, not averaged — `clanPoints = sum of members' monthly HP`. The 50-cap bounds the size advantage and it gives clans a reason to recruit. `avgHp` is kept alongside so small active clans can still show they punch above their weight. `communityScore()` (per-member) still divides by *peak* monthly roster so admins can't boost standing by purging low scorers.

**Leaderboard is individuals only** (`LeaderboardScreen.tsx`): your rank, then your HP broken into Heart/Mind/Soul, then the individual board defaulting to your area + age band with pickers, then All Stars (all areas, all ages). **The clan board lives on the Clan tab**, not here — `src/components/ClanBoard.tsx`, rendered by `ClanScreen` above Events. It was extracted into a component precisely so the move didn't leave a second copy behind; two clan boards is how two screens end up disagreeing about who is winning. Clan order is: standing → Moving up → MVPs → Members → **standings** → Events → Friends & family → Invite.
- **Subscription** (`src/data/subscription.ts`): provisioned but off (`FREE_FOR_EVERYONE = true`). Hard rule — money never buys points, tier, rank, prize eligibility or extra communities. Plus sells depth and a member kit. Merch is **included with every subscription, never awarded by ranking** — ranking subscribers for goods is paid entry to a prize competition (Prize Competitions Act). Founding-member scarcity is by join order, never performance.
- **Streaks**: consecutive days hitting goal, with earnable freeze days. A missed day should never read as a harsh failure state — rest days are neutral, not red (`isRestDay` in `StreakInfo.last7Days`).
- **Improvement board**: parallel leaderboard ranked by % above the user's own 30-day average, independent of raw step volume.
- **Percentile framing**: leaderboards should surface "top N%" alongside raw rank, since raw rank alone reads as failure for most users. *(Intent, not yet built — there is no `percentileFor()` in `src/`, despite this file having claimed one for months.)*
- **Coach** (`src/data/coach.ts`): one gentle nudge on Today, or none. `coachNudge()` returns at most one `Nudge` and `null` is the common answer. **The weather sentence belongs to the coach**, not to a line under the Today header — it used to be both, so the app gave weather advice twice, three lines apart. `Weather.caution` (heat, rain, storm) fires a `conditions` nudge that outranks all progress talk, because "take water" matters more than "12 points to go"; pleasant conditions come through the lower-priority `window` nudge. **`practice` (`src/data/practice.ts`) is the yoga/breathing/hydration nudge** — it fires on a rest day or after ≥5 active days in 7, and each prompt carries its own reason (the suggestion and the trivia are ONE sentence on purpose: a fact with no reason to be on screen is filler, and a second card would breach the one-voice rule). Rotation is by `dayIndex`, deterministic so advice doesn't rewrite itself between renders. Practice sits BELOW `close` — someone twelve points off a full day wants to hear that, not a suggestion to sit down. **Rest outranks every other nudge** — a long streak plus a heavy week yields "take a day", not "39 points to go". No push notifications; in-app only. The tone rules are written out in the module header and the simulation asserts the rest-priority and before-6am-silence invariants.
- **Month momentum** (`monthMomentum()`): month-over-month change measured as HP **per day**, never raw totals — the current month is nearly always partial, and comparing totals reports the calendar rather than the person. **Only gains are rendered**; a down month shows nothing at all, not a grey arrow.
- **Reactions** (`src/data/reactions.ts`): a fixed four-emoji set on friends, family and clan members, capped at 3/person/day. Fixed set, so there is nothing to moderate — free-text comments are deliberately NOT built, because `docs/SPEC.md` cut the in-app feed specifically to avoid the moderation obligation. Adding a `TextInput` here is the line.
- **Event links**: `eventLinkFor()` produces `steprank://event/<id>`, resolved by the `linking` config in `RootNavigator` into the Clan stack's `EventDetail`. That screen is the only caller of `canCheckIn()`, which decides join-vs-view-only for someone arriving from a shared link. Universal `https://` links are NOT wired — they need a real domain serving `apple-app-site-association`.
- **Badges** (`src/data/badges.ts`, 95 total: 28/23/20/16/9 by rarity): three axes — rarity (rookie→mythic), scope (individual/community), pillar (heart/soul/mind/all). Activity ladders cover yoga, dance, strength, swim, and every race distance to Ironman.

  **Every badge carries a `metric`** naming which measured quantity its `target` applies to, so `badgeProgress()` can score it. `progress`/`earned` are derived (`MY_BADGES` in mockData), never typed — they used to be literals on all 95 and contradicted the same screens they sat on. Two metrics are deliberately not derivable: `community` (depends on other people) and `manual` (measures something the app doesn't track). The simulation asserts what a casual year earns — currently 22/23 rookie, 13/15 regular, 9/11 rare, 4 epic, 0 mythic, landing in Rare.
- **Streaks** (`streakDays()` in `scoring.ts`): a run of days that reached the target. **One rest day bridges the run; two in a row end it.** Taken literally, "rest never breaks a streak" makes every streak 365 days, because a day you did nothing looks identical to a day you rested. One day off is training, a week off is a break.
- **Day history** (`src/data/dayLog.ts`): `recentDays()` returns dated entries with timestamped, pillar-coloured activities whose points sum exactly to the day's total. Built from the per-day `DayScore`s the `MONTHS` generator produces, with real `SESSIONS`/`MEALS` fixtures winning where their dates match. **Not a feed** — SPEC.md cut the social feed to avoid a moderation obligation; this is the user's own private history.
- **The ledger** (`src/lib/ledger.ts`, **v3**): now actually written to, and it stores enough to REDRAW a day, not just prove its arithmetic. v2 kept `at/kind/pillar/points`; v3 adds `label`, `detail`, `verified`, a flat `metrics` number map per activity (distanceKm, steps, durationSec, avgHeartRate, maxHeartRate, activeKcal…) and day-level `vitals`. Without that, the ledger the app calls permanent could not answer "what did I do on 12 August?" and Session had to rebuild past days from the mock generator. **`payload()` appends, never inserts** — a v1/v2 entry renders the new fields empty and hashes to exactly the string it always did, so old chains still verify. `sealDay()` scales pillars by `total / raw` before appending, because `appendDay` computes `total = heart + soul + mind` while `scoreDay` returns `min(dailyCap, raw)` — handing it raw pillars records a capped day above what it scored, and `verifyLedger` would pass on the same wrong sum. `AppContext` seals elapsed days on load; today is never sealed.
- **Multiplier** (`src/data/multiplier.ts`): one number = 1 + activeBonus(max 0.30) + streakBonus(max 0.70), capped 2.0x, resets monthly. Streak must stay worth more than active days — that ratio is the design, not a tuning knob.
- **Activity bonuses** (`src/data/activities.ts`): per-activity monthly caps plus a 600 HP/month overall ceiling. For endurance events the cap *is* the health advice. Capped-out activities still count as movement; only the bonus stops. Every activity requires named watch signals — nothing self-reported.
- **Daily cap**: enforced in `scoreDay()` via `dailyTargetFor().dailyCap` (1.5x the ideal day) rather than a flat 25k — both an anti-overexertion and anti-cheat guardrail. It was declared but read by nothing for most of Phase 1.
- **Session is watch data, not a stopwatch** (`SessionScreen.tsx`): there is no "start a session" button and there must not be one again. It assumed people open the app before exercising, which is not how a watch-backed product works — anything that only counts when you remember to press start punishes the forgetful and makes the honest data second-class. The screen is `Sync now` → **today as a chronological timeline** → day-level vitals → the meal camera → History **from yesterday**. The timeline is deliberately NOT grouped by pillar: that is how the score is structured, not how a day is lived, and it put the 07:12 walk four screens from the 08:05 breakfast. Every row opens to the measurements, which differ by pillar because the useful question does. It reads `recentDays()[0]` — the same source as the history below, so the two cannot disagree. `activeKcal` is expenditure measured by the watch and belongs to Heart; it must never appear near Soul, where it would turn a meal photo into a calorie ledger. `WATCH_SYNC` carries the last-sync timestamp because a screen made entirely of pulled data has to say how old it is.
- **`FitnessVitals` must never grow a body metric.** No weight, no composition, no calorie figure — it is the one type where "show every metric the watch offers" would cross the disordered-eating line in docs/PRODUCT-NOTES.md by accident.
- **Clan search and join requests** (`ClanSearchScreen.tsx`, `JoinRequest` in `community.ts`): search returns nothing for an empty query, deliberately — a screen that lists strangers and their health data on open is a directory, and that is ruled out. `canAcceptRequest()` enforces the 50-member cap and the pincode binding at the permission layer, so a request that can't be accepted still appears with the reason rather than being silently hidden. Moderation is `approve_request` (owner + admin), the same permission that governs removing a member.
- **Age bands**: leaderboards split by band as well as zone (`zonePeopleByBand`, `myAgeBandRank`). Signup is 18+, so `youth` never appears as a filter option.

Cash prizes and payments are explicitly blocked pending legal review — don't build payment flows without being asked.

@AGENTS.md
