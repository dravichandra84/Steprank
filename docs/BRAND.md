# StepRank — Brand & Design

Third companion to `SPEC.md` (*what to build*) and `PRODUCT-NOTES.md` (*why*).
This file is **how it should look, how it should feel, and how it should pay
for itself**.

Written 19 Aug 2026. Every number about the code was checked against the code;
every colour figure was computed, not eyeballed; every name was checked against
the stores and DNS on that date. Where something is an opinion it says so.

---

## The headline

**This product's ethics are years ahead of its presentation.**

Look at what is already true, in code, today:

- Rest days render neutral, never red (`StreakInfo.isRestDay`).
- Rest **outranks every other coach nudge** — a long streak plus a heavy week
  yields "take a day", not "39 points to go" (`src/data/coach.ts`).
- Sleep is scored on **consistency, never duration**, at every age.
- BMI never reaches the UI. No number, no category, no judgment.
- The reaction vocabulary is four fixed emoji, all reacting to *effort*, none
  of which can be read as a comment on a body (`src/data/reactions.ts`).
- No push notifications at all.
- Money cannot buy points, tier, rank, prize eligibility or communities.
- A faked 100k-step day scores exactly what a real 15k one does.

Gentler Streak got written up across the design press for a *subset* of that
list ([Sketch case study](https://www.sketch.com/blog/gentler-streak/)).
StepRank has all of it and communicates none of it. The interface is saturated
neon on near-black — `#00F5A0` mint, `#FF2E93` magenta, `#00D9FF` cyan — which
is the visual register of a trading app or a shooter, not of something that
tells you to go to bed.

**Everything in this document is downstream of closing that gap.** The design
work is not "make it prettier". It is making the surface tell the truth about
the product underneath it.

---

## Part 1 — What the category has settled on

Five rules, each with StepRank scored against it. Sources at the end of the
section.

### 1. One hero number. Everything else is subordinate.

Apple has three rings. Oura has Readiness. WHOOP has Recovery. You can glance
at any of them from across a room and know how you're doing.

*StepRank:* the hard part is **already done** — one currency, Health Points, no
XP, no second score, and `points.ts` documents why the second currency was
killed. But the Today screen then renders HP, the streak, the coach card, the
badge grid, sleep and the rings at roughly comparable visual weight: one hero card, one coach card, then **six collapsible sections**.
The hierarchy exists in the data model and not on the screen.

**Do:** HP becomes unambiguously the largest thing on Today. Everything else
drops a level. If two things are the same size, neither is the answer.

### 2. Readiness has displaced output.

The whole category moved from *did you do enough* to *should you do more
today*. That shift is why Oura and WHOOP command subscriptions that step
counters don't.

*StepRank:* `coachNudge()` already encodes the strongest version of this — rest
beats every other nudge, at most one nudge fires, and `null` is the common
answer. **This is the single most defensible thing in the product** and it is
currently one small card among eight.

**Do:** give the coach the position of a headline, not a footnote. When the
answer is "rest today", that *is* the screen.

### 3. Data gets translated into language.

Gentler Streak's entire thesis: raw numerals are a spreadsheet, and a
spreadsheet is not something anyone opens at 7am.

*StepRank:* `points.ts` argues this in its own header — *"'sleep consistency
score' is a spreadsheet column, 'Mind Points' is something a person will
actually say out loud"* — and then the screens go back to numerals. The
vocabulary layer (`words` in `theme.ts`) is used **three times in the whole
app**, and all three go through the *legacy* aliases (`words.sweat`,
`words.fuel`) rather than the current Heart/Mind/Soul vocabulary.

**Do:** every number on a primary surface gets a sentence, or gets demoted.
"6h 52m, close to your usual" beats "72%".

### 4. Colour restraint. One accent does the work.

*StepRank:* `palettes.ts` carries nine competing saturated hues — `heart`,
`soul`, `mind`, `health`, `primary`, `accent`, `electric`, `hype`, `gold` —
and the backgrounds (`#0A0A12`, `#161320`) are blue-violet tinted, which is a
"tech product" signal rather than a calm one.

**Do:** Part 2. This is the largest single change in the document.

### 5. Type carries hierarchy, not colour.

*StepRank:* `typography` has **no weight below 400**, and every heading is 800
or 900. `display` is 900 at 40px with -1.5 letterspacing. When everything
shouts, nothing is emphasis, and colour gets recruited to do a job that weight
and size should be doing — which is exactly how you end up with nine accents.

**Do:** add a 300/light weight for large display numerals (a big number at
weight 300 reads as *confident*; at weight 900 it reads as *urgent*), and drop
the heaviest headings from 900/800 to 700/600.

> **Sources:** [Sketch — How Gentler Streak brings kindness to
> fitness](https://www.sketch.com/blog/gentler-streak/) ·
> [Gentler Stories](https://gentlerstories.com/gentlerstreak) ·
> [Yu-kai Chou — gamification in fitness
> apps](https://yukaichou.com/gamification-analysis/top-10-gamification-in-fitness/)

---

## Part 2 — Colour

### 2.1 What is actually wrong (measured, not asserted)

**Contrast is worse than a first pass suggests.** Measured against `surface`
alone, only one value fails — DAY `gold` `#C79A00` at **2.61:1** on white,
which carries the podium and All Stars accents. But a card sits on a page, and
measured against **both** `surface` and `bg`, DAY fails on eight foregrounds
(`soul` 3.74, `health` 3.41, `primary` 2.97, `accent` 3.13, `electric` 3.45,
`gold` 2.44, `silver` 3.43, `bronze` 4.24) and DUSK on one (`primaryDim` 3.81).
Night is clean apart from `textFaint`, which is AA-large by design.

*This correction came from `scripts/palette-check.ts` — the first draft of this
section measured against `surface` only and said "exactly one failure". Which
is the argument for the script.*

**The real defect is colour-blind separation.** The three pillars are
identified by colour in the HP breakdown bars, the day-log dots and the badge
pillar tags. Simulating dichromacy with the Viénot 1999 transform and measuring
the result with CIEDE2000:

| pair | normal vision | deuteranopia | protanopia |
|---|---|---|---|
| NIGHT heart `#FF3D71` ↔ soul `#4ADE80` | ΔE 84.1 | **ΔE 12.1** | **ΔE 11.8** |
| DAY heart `#D81E56` ↔ soul `#12924C` | ΔE 75.7 | **ΔE 9.9** | **ΔE 13.0** |

ΔE00 below about 15 is not reliable for telling two *categories* apart at
swatch size. Red-versus-green is precisely the axis dichromats lose, and
roughly 8% of men are affected. **Heart and Soul are currently the same colour
for them.**

**And the pillar colour is also the error colour.** In night and dusk,
`heart`, `danger` and `demotion` are all `#FF3D71`. The colour that means "you
moved today" is the colour that means "something went wrong".

Three smaller findings from the same audit:

- `app.json` declares `userInterfaceStyle: "dark"` while the app runs a
  clock-driven **light** DAY palette from 06:00. The OS status bar and native
  surfaces are wrong every morning.
- `adaptiveIcon.backgroundColor` is `#E6F4FE`, a pale blue that appears in no
  palette in the app.
- `gradients` in `theme.ts` still uses the retired `move`/`sweat`/`fuel`/
  `reset` vocabulary with hardcoded night-only hexes that never follow the
  clock.

### 2.2 The direction

**Warm neutrals, and an earth triad for the pillars.**

Two things fall out of one decision. The pillars move to **terracotta ·
marigold · indigo** — which is both the palette of the market this app is built
for, and, conveniently, the red / amber / blue axis, which is the axis
dichromats *keep*. Moving Soul off green is what fixes the colour-blind
failure; it also happens to make food read as warm rather than as *salad*,
which is the same judgment `points.ts` already made when it swapped the leaf
icon for a plate.

The backgrounds go from blue-violet to warm charcoal and warm cream. Same idea:
the violet cast is what makes the app read as a tech product.

Role changes:

- **`health` becomes jade**, the one brand accent, and `primary` is the same
  colour.
- **`danger` gets its own hue**, and appears only on genuinely destructive
  controls — delete account, leave clan.
- **`demotion` stops being red entirely** and becomes `textDim`. A tier drop is
  not an error. This is the same rule the app already applies to rest days, and
  it was being contradicted three lines away in the same file.

> **Correction.** An earlier draft of this section proposed retiring `electric`
> and `hype` into `mind` and `heart`. **That was wrong and was not
> implemented.** With `primary`, `mind` and `gold` they are the five steps of
> the badge rarity ladder in `RARITY` (`src/data/badges.ts`), and `BadgeGrid`
> draws the medal border and progress fill in the rarity colour with **no
> rarity label in the cell** — so it is a colour-only encoding, exactly like the
> pillars. Collapsing them would have made Regular and Rare the same colour: the
> defect this document exists to fix, reintroduced one section later. Both roles
> stay, re-tuned to the new register, and the ladder is now asserted.

### 2.3 The rule that matters more than any hex

> **Colour is never the only signal.**
>
> Every pillar-coloured element also carries its glyph or its label.
> `POINTS[kind].icon` already gives ❤️ 🧠 🍽️ — use them.

This is not a fallback for the palette failing. **Four simultaneous
colour-coded categories cannot be made reliably distinguishable by colour alone
within the AA contrast band** — the maths doesn't allow it, and any palette
claiming otherwise is wrong. The palette below optimises the *three pillars*,
which do appear as peer swatches; `health` is exempt because it only ever
appears as the largest number on screen, with ⚡ and the letters "HP" beside it.

### 2.4 The palette

**Two contrast floors, not one.** Body text (`text`, `textDim`) clears WCAG
1.4.3 AA at **4.5:1**. The chromatic roles clear **3:1**, which is what WCAG
1.4.11 (non-text UI components) and 1.4.3 (large text) actually ask of ring
strokes, bar fills, pills and large bold numerals.

That distinction is load-bearing, and getting it wrong was visible. The first
version of this palette held *everything* to 4.5:1, and on a white card only
dark colours clear 4.5 — so it came out brick red and mud ochre, with Heart and
Soul just **21.3 ΔE apart in normal vision**. Technically different; not
obviously different. Optimising the colour-blind case had quietly cost the case
every single user experiences.

**The cost of 3:1, stated plainly:** a chromatic role is not sufficient for
small body text on a light ground. Pillar colours are for graphics, pills and
large numerals; small text takes `text` or `textDim`.

So the pillar bars are now two separate assertions — **≥ 35 ΔE in normal
vision**, **≥ 20 ΔE under simulated deuteranopia and protanopia**. These are the
values in `src/theme/palettes.ts`, and `npm run palette` asserts them.

#### NIGHT — 21:00–05:59, warm charcoal

| role | hex | on surface |
|---|---|---|
| `bg` / `surface` | `#12100E` / `#1B1815` | — |
| `surfaceRaised` / `surfaceHigh` / `border` | `#26221E` / `#322D28` / `#3A342E` | — |
| `heart` — vermilion | `#F5442A` | 4.83 |
| `soul` — marigold | `#FFD65C` | 12.65 |
| `mind` — indigo | `#5F6DFF` | 4.31 |
| `health` / `primary` — jade | `#2BE0A0` | 10.55 |
| `primaryDim` | `#17966B` | 3.44 |
| `accent` | `#FFA83D` | 8.99 |
| `electric` — *also RARITY regular* | `#00E1FF` | 11.19 |
| `hype` — *also RARITY epic* | `#E97BFF` | 7.62 |
| `danger` — destructive only | `#FF2986` | 4.64 |
| `text` / `textDim` / `textFaint` | `#F5F1EA` / `#B0A79C` / `#7A7168` | 15.70 / 7.45 / 3.69 |
| `gold` / `silver` / `bronze` | `#FFD54F` / `#C6C0B6` / `#D18F52` | 12.35 / 9.63 / 6.79 |

Pillars **44.2** normal, **26.1** colour-blind. Rarity ladder **23.7**.
`danger` vs `heart` **24.3** — they used to be the same hex.

#### DUSK — 17:00–20:59, golden hour

| role | hex | on surface |
|---|---|---|
| `bg` / `surface` | `#1A1512` / `#241E1A` | — |
| `surfaceRaised` / `surfaceHigh` / `border` | `#2F2823` / `#3B322B` / `#453A32` | — |
| `heart` | `#F85B3C` | 5.14 |
| `soul` | `#FFDC7A` | 12.36 |
| `mind` | `#7885FF` | 5.17 |
| `health` / `primary` | `#3AE6AC` | 10.86 |
| `primaryDim` | `#23A87C` | 4.30 |
| `accent` | `#FFB74D` | 9.53 |
| `electric` | `#0AE2FF` | 10.90 |
| `hype` | `#EE8AFF` | 8.26 |
| `danger` | `#FF338B` | 4.85 |
| `text` / `textDim` / `textFaint` | `#FBF3E8` / `#BCB0A2` / `#857A6E` | 14.96 / 7.74 / 3.92 |
| `gold` / `silver` / `bronze` | `#FFD866` / `#CFC7BC` / `#DB9860` | 11.94 / 9.87 / 6.75 |

Pillars **40.3** normal, **30.3** colour-blind.

#### DAY — 06:00–16:59, warm cream

| role | hex | on white |
|---|---|---|
| `bg` / `surface` | `#F7F4EF` / `#FFFFFF` | — |
| `surfaceRaised` / `surfaceHigh` / `border` | `#F1EDE5` / `#E7E1D6` / `#DFD8CB` | — |
| `heart` — rose | `#E8194F` | 4.49 |
| `soul` — vivid amber *(graphic)* | `#E89A00` | 2.11 |
| `soulInk` — for small text | `#7E6100` | 5.32 |
| `mind` — cobalt | `#1D4ED8` | 6.70 |
| `health` / `primary` — jade | `#00875E` | 4.62 |
| `primaryDim` | `#00694A` | 6.75 |
| `accent` | `#C46A00` | 4.02 |
| `electric` | `#0098C2` | 3.42 |
| `hype` | `#C011B4` | 5.69 |
| `danger` | `#8F1452` | 9.09 |
| `text` / `textDim` / `textFaint` | `#17140F` / `#5A5348` / `#8A8276` | 18.37 / 7.59 / 3.79 |
| `gold` / `silver` / `bronze` | `#AF8000` / `#7C8391` / `#B06B2F` | 3.24 / 3.47 / 3.84 |

Pillars **41.1** normal, **25.0** colour-blind. Day remains the tightest of the
three — on a light ground every colour must be darker, which compresses the
range available to separate rose from gold — but 41.1 against the original
21.3 is the difference between "two reds" and "two colours".

**Soul is the one pillar with two tokens**, and the reason is measurable rather
than aesthetic. The 3:1 graphics floor caps *any* hue at about 0.27 relative
luminance; at that luminance a yellow is a gold-brown. Two attempts at a single
token — `#C87B00`, then `#AD8800` — both shipped mud, because the floor and not
the hue was the constraint.

So `soul` is vivid `#E89A00` for rings, fills and large numerals, and `soulInk`
`#7E6100` carries every small numeral through `pillarInk()`. The vivid value is
the single deliberate exemption in `scripts/palette-check.ts`, and it is only
safe because Soul never carries meaning alone: the ring's value is its arc
length, its identity is the 🥗 glyph inside it, and its numbers are ink. If any
of those three stops being true, the exemption has to go with it.

Colour-blind separation *improved* in the process, 23.7 → 25.0.

`promotion` = `health`. `demotion` = `textDim`. `neutral` = `border`. Legacy
aliases `move`/`sweat` → `heart`, `fuel` → `soul`, `reset` → `mind`, `vigor` →
`health`.

### 2.5 Make it an assertion, not an opinion

**`scripts/palette-check.ts` ships with the palette.** `npm run palette`, run
the way `npm run simulate` is. Nineteen checks:

1. body text ≥ 4.5:1 on both `surface` and `bg`; chromatic roles ≥ 3:1, the
   WCAG bar for graphics and large text — see §2.4 for why that split matters;
2. every pillar pair ≥ ΔE00 **35 in normal vision** and ≥ **20** under
   deuteranope and protanope simulation;
3. `danger` ≥ ΔE00 20 from `heart`, and never the same hex;
4. `demotion` is neither `danger` nor `heart` — a tier drop is not an error;
5. the five `RARITY` steps ≥ ΔE00 20 apart, checked on the real map so a
   mis-pointed role is caught and not merely a bad hex;
6. every role in the `Palette` type present in all three palettes.

Separation is only required where colour is the **only** carrier. Pillars get
the strict rule because bars and dots have nothing else. Rarity is checked in
normal vision only — five simultaneous categories cannot survive dichromacy on
colour alone inside the AA band, and the badge's own icon and name still
identify it. `danger` is not checked against `hype`: Epic badges live in the
badge grid, destructive confirmations live in Settings, and no screen asks a
user to tell them apart.

This repo's whole culture is *derive, don't type*. A palette whose
accessibility is a matter of taste is the same failure mode as the hand-typed
badge progress that drifted for months — and the fix is the same one. It earned its keep twice over: it caught the contrast error in §2.1 of this
document, and the first palette it passed was one a human took one look at and
called dull — which is why the normal-vision bar exists at all. A script can
only assert the thing you thought to measure.

---

## Part 3 — The name

### 3.1 The case against StepRank

Both halves are working against the product.

**"Step"** undersells it. Steps are one input to one pillar of three. The name
promises a pedometer; the app is a habit ladder with sleep, meals, clans and a
tier system.

**"Rank"** leads with the demotivating half. `SPEC.md` and `CLAUDE.md` both
argue — at length, and correctly — that raw rank reads as failure for most
users, and that percentile framing exists specifically to soften it. The name
puts the thing being softened first, on the home screen of the phone.

**And the market is crowded at exactly that prefix.** StepSetGo is *India's*
step-rewards app with 10M+ users
([Play Store](https://play.google.com/store/apps/details?id=com.pepkit.ssg)),
alongside StepsApp, Stepz and a long tail of "walk & earn" clones. Sharing a
prefix with the incumbent in your own launch market is an ASO problem before
it's a branding one.

### 3.2 What a store name is actually for

App title is the single most heavily weighted field in both stores' search
ranking. The convention that wins is **brand first, keywords in the
descriptor** — `Calm: Sleep & Meditation`, `Spotify: Music and Podcasts` — so
the brand can be short and distinctive while the keywords still index
([MobileAction](https://www.mobileaction.co/blog/how-to-name-an-app/),
[App Radar](https://appradar.com/academy/app-name)).

That means the name itself does **not** have to say "steps". The subtitle does
that. This is what buys the freedom to pick something better.

### 3.3 Domains: stop letting them drive this

Checked by DNS on 19 Aug 2026. Every single-word `.com` on every candidate
below is registered — `kadam`, `nitya`, `riyaz`, `abhyas`, `charya`, `keel`,
`cadence`, `upkeep`, `onward`, `threefold`, all gone. That is simply the state
of the internet, and `getX.com` / `X.app` / `X.in` is the normal modern
pattern.

**So: check the stores and the trademark register, not the domain.** The domain
is a solvable problem for every one of these.

### 3.4 The shortlist

Store collisions checked 19 Aug 2026. This is where candidates actually die.

| name | means | verdict |
|---|---|---|
| **Kadam** | step / footstep (Hindi, Urdu, Marathi); *kadam badhāo* = move forward | ❌ **Rejected.** [Kadam: Run, Walk, Ride](https://play.google.com/store/apps/details?id=com.kadam.fitness) already exists on Play, plus Smart Kadam and Kadampe. Direct collision, same category, same market. It was my favourite until I looked. |
| **Riyaaz** | the daily practice you do whether or not you feel like it (Urdu/Hindi) | ⚠️ Best *metaphor* on the list — riyaaz is literally consistency-over-talent. But [Riyaz](https://play.google.com/store/apps/details?id=com.musicmuni.riyaz) is a 3M-user Indian singing app. Different category, same country, high confusion. |
| **Abhyas** | practice, repeated exercise (Sanskrit) | ⚠️ Meaning is ideal. Crowded with Indian edtech apps using it. |
| **Nitya** | daily, constant, unceasing (Sanskrit) | ✅ Strong. Short, soft, globally pronounceable, means the product's core claim. Used by yoga/wellness brands but no app collision found. |
| **Trikon** | triangle (Hindi/Sanskrit) — the three pillars | ✅ Strongest availability. Only collision is *Trikon Link*, a VoIP client. `trikon.app` free. Ties the name to the three-pillar structure, which is the actual differentiator. |
| **Saath** | together (Hindi) | ⚠️ Perfect for clans, silent on health. Half the product. |
| **Upkeep** | keeping a thing in good condition | ✅ English, warm, contains "keep" (streaks), and describes maintenance rather than achievement — the right emotional register. Collides with UpKeep, a US maintenance-software company; different category, but a real trademark conversation. |
| **Daylit** | coined; "lit by day", "day lit" | ✅ Coined, so no meaning to fight and no collision. Weakest semantics of the list. |

### 3.5 Recommendation

**Trikon**, with **Nitya** as the close second.

Trikon wins on the thing that matters: it names the *differentiator*. Every
competitor in this market counts steps. This one scores three pillars and
requires all three, and a name meaning "triangle" makes that structural
argument before the user opens the app — while giving the logo an obvious,
ownable geometric form. It is also the only candidate that is genuinely clear
on both stores and has a matching domain.

Nitya wins on warmth and says "consistency", which is the *other* core claim.
Pick it if the brand should feel gentle rather than structural.

Store title, either way, in brand-plus-descriptor form:

```
Trikon: Steps, Sleep & Clans
```

### 3.6 What a rename costs — measured

Not scary, and cheapest right now, since nothing is published:

- **32 lines** containing `StepRank` across **13 files** (docs, screens,
  `identity.ts`, `subscription.ts`, `badges.ts`, `community.ts`).
- ~25 lowercase identifier sites: `slug`, `scheme`, `bundleIdentifier` /
  `package` (`com.steprank.app`), `package.json` name, the `steprank://`
  prefix in `RootNavigator`, and the Drive backup filename.
- **The only two needing care:** the bundle ID (free to change before first
  publish, effectively impossible after) and four `secureStorage` keys —
  `steprank.profile.v1`, `steprank.ledger.v1`, and the Google Drive token/file
  keys — which need a read-old-write-new migration of exactly the kind
  `AppContext` already contains.

> **Aside, found while counting:** `STORAGE_KEY` and `LEGACY_PLAINTEXT_KEY` in
> `AppContext.tsx` are the *same string*, so the migration that exists is
> currently a no-op. Worth fixing whether or not the rename happens.

---

## Part 4 — The logo

### 4.1 Constraints, before concepts

These kill most ideas, so they go first. Current guidance across both stores
converges on: one recognisable element, no secondary symbols, no text, strong
silhouette, readable at the smallest size
([Apptweak](https://www.apptweak.com/en/aso-blog/how-to-design-an-app-icon),
[MobileAction](https://www.mobileaction.co/guide/app-icon-guide/)).

1. Must hold at **40pt**.
2. Must decompose to a **single-colour silhouette** for Android's monochrome
   layer.
3. Must separate into clean foreground / background layers for Android adaptive
   icons **and** iOS Liquid Glass.
4. No gradients doing structural work, no thin strokes, no type.

### 4.2 The concept

**Three arcs of a circle at 120°, evenly gapped, with one arc overrunning its
stop.**

- The ring reads as *a day, closing* — familiar from the whole category, so it
  needs no explanation.
- The three gaps read as *three pillars*, which is the actual product.
- The overrun is the idea: **this is not about closing a perfect circle.** It
  reads as forward motion, and it is a visual statement of the product's real
  position on rest and on streaks that bend rather than break.

It is one shape, so it silhouettes cleanly. It has no small parts, so it
survives 40pt. Foreground = the arcs, background = a flat warm field; that is
the Android split and the Liquid Glass split, done.

Colour: the three arcs in `heart` / `soul` / `mind`, or — better for the
monochrome layer and probably better full stop — **all three arcs in one
colour**, with the *gaps* carrying the meaning. Decide by building both.

If the name becomes **Trikon**, the arcs can be chords of a triangle instead of
a circle, and the mark and the name say the same thing.

### 4.3 Alternates, so there is something to reject it against

- **The overstep.** A single footprint whose sole is made of three bands. More
  literal, more warmth, worse at 40pt, and it re-commits to "steps" — which is
  the framing being moved away from.
- **The bridge.** Three vertical strokes of unequal height joined by a
  baseline — a bar chart that isn't a bar chart. Best silhouette of the three,
  coldest feel, and dangerously close to generic analytics iconography.

### 4.4 What to build

Master SVG in `assets/brand/`, plus a generation script producing `icon.png`,
the three Android adaptive layers, `splash-icon.png` and `favicon.png`.

The current asset set is **untouched Expo scaffolding** — `icon.png` is a
393 KB default template graphic, and every file is dated the day the project
was created.

---

## Part 5 — Motivation and engagement

### 5.1 Already right — do not let a redesign break these

Listed because they are load-bearing and easy to lose:

- Rest outranks every other nudge; at most one nudge; `null` is common.
- Rest days are neutral, never red.
- No push notifications.
- Fixed four-emoji vocabulary, all about effort, nothing to moderate.
- Sleep on consistency, never duration.
- BMI never surfaces.
- The daily cap makes spoofing pointless.
- Only gains are rendered in month momentum — a down month shows nothing, not
  a grey arrow.

### 5.2 Gaps, highest value first

**1 · Percentile framing still does not exist.** `CLAUDE.md` admits this in
writing: there is no `percentileFor()` anywhere in `src/`, despite the file
having claimed one for months. "**Top 18% in your area**" beside "#47" is the
cheapest motivation fix available in this codebase, and the docs have been
asking for it for most of Phase 1. Rank alone tells the median user they are
losing. Percentile tells the same user, from the same data, that they are
ahead of most people.

**2 · The individual improvement board does not exist either.** Clans have
`improvementPct` (`src/data/community.ts`); people don't. This is the ladder a
slow starter can actually win — ranked by percent above your *own* 30-day
average, independent of raw volume — and it is the stated answer to the
retention problem the entire gamification design exists to solve. It is
described in three documents and built in none.

**3 · The monthly reset is an unmarked cliff.** On the 1st everyone drops to
zero with no closing moment. Ship a **sealed-month card**: *"July: 3,412 HP over 31
days — your best month, and where you reached Rare."* `MonthHistoryEntry`
already carries `hp`, `days`, `tier` and `reachedTier`, so the card needs no
new data. (Days-at-goal would be a nice addition and is *not* currently in
that type — it would have to come from the day log.) A reset that is narrated as an ending is a chapter break; a reset that
is silent is erasure, and erasure is when people delete the app.

**4 · There is no defined re-entry after a lapse.** Freeze days exist as fields
(`StreakInfo.freezeDaysAvailable`) and `coach.ts` offers them, but nothing
*earns* them and there is no "welcome back, here's where you pick up" path.
Lapse recovery is where habit apps lose people — not on day 1, on day 9 after
missing days 6, 7 and 8. This is worth more than any new feature.

**5 · The first session has no payoff.** Onboarding ends and hands over a Today
screen of zeros. The first 60 seconds are the retention decision. Give the
first session something to *finish*: seed the first day from whatever the watch
already has, or make the first meal photo the onboarding's last step so the
user arrives with points on the board.

**6 · No notifications means the app must supply its own reason to open.** That
constraint is right and should stay. But it makes the coach card carry the
entire job of "why open this today", and one nudge is thin for that. Candidates
that don't break the no-nagging rule: what changed on the leaderboard since you
last looked, one clan member's milestone, the sealed-month card, a badge that
moved from far to close.

### 5.3 A tone rule worth writing down

The app should never tell the user they failed. It has almost achieved this
already — but the copy audit is worth doing once, deliberately, because a
single "You missed your goal" undoes the credibility that every other screen
has been building.

---

## Part 6 — Monetisation without the rip-off feeling

### 6.1 The starting position is unusually good

`src/data/subscription.ts` already commits to things most of the category
won't:

- Money never buys points, tier, rank, prize eligibility or communities.
- Merch is **included with** a subscription, never awarded by ranking — the
  file correctly identifies that ranking subscribers for goods is a paid-entry
  prize competition under the Prize Competitions Act.
- Founding-member scarcity is by **join order**, never performance.
- Free for everyone under 1,000 members, framed as a promise to early users who
  are carrying the risk of an unproven app.

That is a better foundation than most paid health apps have. The problems below
are three specific things, not a rethink.

### 6.2 Problem 1 — `history_beyond_90_days` paywalls the user's own past

This is the one entitlement that will read as extortion, and it is worth being
blunt about why. Every other item in `PLUS_ENTITLEMENTS` sells *forward* —
deeper trends, export, badge showcase, early event access, the member kit. None
of them takes anything away. `history_beyond_90_days` takes back data the user
generated, that they already had, that costs nothing to keep showing them.

That specific move — reaching backwards to lock something the user already
owned — is the exact shape of the feeling this whole section is designed
against. And it is being actively policed: Apple pulled Cal AI from the App
Store in April 2026 over paywall practice, reinstating it four days later after
fixes ([Paddle](https://www.paddle.com/blog/what-cal-ai-taught-us-about-app2web)).

> **Rule: the free tier keeps everything that decides rank, *and* everything
> the user created.** Plus sells only what is forward-looking.

Replace it with something that is genuinely additive — *analysis* of full
history (seasonality, year-on-year, per-pillar trend) rather than *access* to
it. Same engineering, opposite feeling.

### 6.3 Problem 2 — the member kit's unit economics are negative

`MEMBER_KIT` is an insulated 750 ml engraved steel bottle, a member tee and a
reflective band, posted to the subscriber. In India that is comfortably more
than ₹499 in goods and shipping alone, before the app earns anything, before
payment fees, before the 15–30% store commission.

`PLANS.plus.annualPaise` is 49900. **The kit costs more than the subscription.**

Three honest options: price the kit separately as a one-off; move it to a
higher tier that covers it; or raise the annual price. What is not an option is
shipping it at ₹499 and discovering the problem at scale.

### 6.4 Problem 3 — annual-only has no on-ramp

Annual plans dominate health-and-fitness subscription revenue (~60%, per
[RevenueCat's State of Subscription
Apps](https://www.revenuecat.com/state-of-subscription-apps)). That is a reason
to make annual the *default and the better deal* — not a reason to refuse
monthly. A monthly plan is how someone who isn't sure yet says yes, and health
and fitness converts at 3–8% against Strava's ~1.7%
([analysis](https://startupsignals.substack.com/p/strava-if-its-not-on-strava-it-didnt)),
so the on-ramp matters.

Suggested: **₹79/month or ₹499/year**, with the annual saving stated in rupees
rather than as a percentage.

### 6.5 What a fair paywall looks like at the moment it appears

Cheap to get right, and precisely where enforcement has landed:

- Show the **actual charge**, not a weekly-equivalent figure. Cal AI's headline
  price was a weekly calculation and not what the user was billed.
- Renewal terms **above the fold**, not behind a toggle.
- One screen, no interstitial, and a visible dismiss.
- **Never ads inside a paid tier.**
- State plainly what Plus does *not* buy. "Plus never affects your rank,
  tier or prizes" is a genuine differentiator in this category and should be
  printed on the paywall, not buried in a source comment.

### 6.6 The thing that is actually worth selling

Not features. **The clan.** A subscription that quietly benefits the whole
clan — the kit, an event budget, a physical presence at a walk — converts on
belonging rather than on FOMO, and belonging is the one thing a free step
counter can't copy. Worth exploring before adding a single further entitlement.

---

## What is needed from you before implementation

1. **Name** — Trikon, Nitya, keep StepRank, or something else. Everything
   downstream (logo, bundle ID, store listing, copy) waits on this.
2. **Logo** — the three-arc mark, or one of the alternates.
3. **Palette** — approve §2.4, or adjust the direction before the values get
   written into `palettes.ts`.
4. **Monetisation** — confirm the free tier keeps all user-generated history,
   and pick a resolution for the member kit's economics.

Items 3 and 4 are independent of the name and can proceed first.

---

## Loose ends noted while auditing

Not brand work, but found here and worth recording rather than losing:

- `docs/SPEC.md` still describes the pillars as **"Move, Eat, Sleep"** with a
  🌿 leaf icon for Soul. The code says Heart / Mind / Soul, and `points.ts`
  deliberately replaced the leaf with 🍽️ because the leaf read as a judgment
  about food quality. SPEC.md is stale on both.
- `STORAGE_KEY` and `LEGACY_PLAINTEXT_KEY` in `AppContext.tsx` are the same
  string; the legacy-profile migration is a no-op.
- `resetOnboarding` is exported and never called.
