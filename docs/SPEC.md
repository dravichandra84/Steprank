# StepRank — Spec (v0.4)

Companion file: `PRODUCT-NOTES.md` — decisions, rationale, anti-cheat plan, full gamification thinking. Read both.

## One sentence
A gamified health app built on three pillars — **Move, Eat, Sleep** — where people compete within their area, earning streaks, badges and rewards for consistency as much as for raw volume.

## Language

One word per concept, used everywhere. "Sleep consistency score" is a spreadsheet; **RESET** is something you screenshot.

| Currency | Icon | Earned by | Weight |
|---|---|---|---|
| **Heart Points** | ❤️ | Workouts and everyday movement | 70% |
| **Mind Points** | 🧠 | Consistent bedtime | 20% |
| **Soul Points** | 🌿 | Meals logged with an in-app photo | 10% |
| **Health Points** | ⚡ | The total of all three | — |

Each icon is chosen to read the same in any language — a heart, a brain, a leaf, a bolt. No text needed to understand the app.

**HEAT** remains the name for the consistency multiplier.

## Health Points and tiers — one currency, one ladder

| | Resets | Drives |
|---|---|---|
| **Health Points this month** | 1st of every month | Leaderboards, prizes |
| **Health Points this year** | 1 January | Your **TIER** |

There is no second currency and no XP. The same earned Health Points are simply read over two windows. HP always breaks down into Heart / Mind / Soul, so "why is my score that number?" is answerable in one tap, everywhere it appears.

**Why the monthly reset:** it keeps the board winnable — a dominant user can't build an untouchable lead, and someone joining on the 20th isn't entering a race that's already lost.

**Why the annual tier reset:** Mythic has to mean "in great shape this year", not "signed up early". That's the only way an exclusive tier stays exclusive.

**Five tiers, each with its own colour**, which tints the entire app background. The colour shift *is* the reward — the app visibly changes as you climb, and with only five tiers the change is rare enough to feel like an event.

| Tier | Year HP | ≈ good days | ≈ days/week | Colour |
|---|---|---|---|---|
| 🌱 Rookie | 0 | — | everyone starts here | Green |
| ⚡ Regular | 2,500 | ~38 | ~0.7 | Cyan |
| 🔮 Rare | 7,000 | ~108 | ~2 | Violet |
| 🔥 Epic | 14,000 | ~215 | ~4 | Magenta |
| 👑 Mythic | 24,000 | ~369 | ~7 | Gold |

**One vocabulary, shared with badges.** The tier names are the same five words used for badge rarity, and deliberately so. The app previously ran two medal ladders side by side — Bronze→Diamond for the user, Rookie→Mythic for badge difficulty — with the Mythic badge colour identical to the Gold tier, so "I'm Gold" and "that's a Gold badge" looked related and weren't. Collapsing to one vocabulary means a Rookie-tier player reads Rookie badges as their natural next step, and a colour means the same thing everywhere. The rarity words also say the right thing for a ladder: they describe how many people are up here, which is exactly what a tier reports.

**No leagues, divisions, numbered levels, or promotion zones.** Those layered four competing answers to "how am I doing?" on top of each other. One ladder, five rungs.

**Thresholds are identical for every age band.** A perfect day is 100 HP at every age, so the same tier represents the same consistency at 25 or 65. "Good days" (65 HP, not a perfect 100) is the framing to show users — nobody plans in annual point totals.

## Badges — individual and community

**95 badges**, shown as a grid of medals, filterable by point type and grouped by the same five rarity tiers as the progression ladder.

| Filter | Count |
|---|---|
| ❤️ Heart | 48 |
| 🌿 Soul | 13 |
| 🧠 Mind | 9 |
| Spanning all three | 25 |

**Individual** (71) — earned alone. **Community** (24) — *cannot* be earned alone: co-workouts, event check-ins, clan streaks, invites, clan titles. Deliberate: **you literally cannot complete your collection without other people**, which makes the badge case a recruiting surface rather than a trophy shelf.

**The rarity curve is front-loaded on purpose.**

| Rarity | Count | Meaning |
|---|---|---|
| 🌱 Rookie | 28 | Day one stuff |
| ⚡ Regular | 23 | A week or two in |
| 🔮 Rare | 20 | Now you're trying |
| 🔥 Epic | 15 | Few people get here |
| 👑 Mythic | 9 | Almost nobody |

The widest tier is the one you can clear on your first day. A ladder whose first rung is "walk 100km" loses everyone in week one; early wins cost nothing and convert a curious installer into a returning user. Roughly 17 of the 28 Rookie badges fall out of simply setting the app up and using it once. Difficulty then climbs as the count falls away, and the top tiers gate on **consistency rather than volume**, so the endgame rewards showing up rather than having free time.

**Soul is deliberately over-represented relative to its 10% point weight.** Food can't be worth many points — a photo is too easy to fake — so recognition does the work instead. Thirteen collectable Soul badges make logging meals feel worth doing without making it worth gaming. Same logic in reverse for Mind: sleep is largely outside a person's control, so it has the fewest badges and none that punish a bad night.

**Every badge carries `howTo`** — the concrete steps to actually earn it, shown on its own detail screen. A badge you can see but can't work out how to earn is a locked box, and locked boxes demotivate rather than motivate. Many also carry a tip that surfaces a mechanic people otherwise miss ("it has to be taken in-app; camera-roll photos don't count — that's the anti-cheat").

Every badge shows a progress bar on one consistent scale: full and coloured when earned, partial with real counts while in progress, an empty track when untouched. Each also shows what % of members hold it — "3% of people have this" makes rarity concrete in a way a colour alone can't.

## Leaderboard structure

The leaderboard is the showcase, so it sits **centre** in the tab bar and opens with answers, not filters.

1. **Two ranks, side by side** — your individual rank, and your clan's rank. The two things people open the app for.
2. **Your Health Points, broken down** — Heart / Mind / Soul bars, tier badge, and when each thing resets.
3. **Individual board** — defaults to **your area and your age group**. Area and age-group pickers sit below it, not above: a board you must configure before it means anything is a board nobody reads.
4. **All Stars** — best performers across *every* area and *every* age group. No filters.
5. **Clan board** — one board for all clans, irrespective of area or age group.

Every row shows the person's tier and their Heart/Mind/Soul split, so a rank is always explainable.

**What resets when:**

| | Resets | Drives |
|---|---|---|
| Health Points (month) | 1st monthly | Individual + clan boards, prizes |
| Health Points (year) | 1 January | Tier — Rookie/Regular/Rare/Epic/Mythic |
| **Lifetime Health Points** | **Never** | Kept in the tamper-evident device ledger + Google Drive |

**Clan Points = the cumulative Health Points of everyone in the clan.** Not an average. Clans cap at 50 members so the size spread is bounded, and cumulative gives clans a reason to recruit. Average HP per member is shown alongside, so a small sharp clan can still see it outperforms per person.

## UI principles

Written down because they're easy to erode feature by feature.

1. **One number per screen.** Today leads with PULSE and three rings. Everything else starts collapsed.
2. **Progressive disclosure.** Detail, explanations, and secondary stats live behind a tap. If it isn't the reason someone opened the app, it starts hidden.
3. **Charts are interactive, not decorative.** Tap a scale chip for day / week / month; tap a bar to select it and the headline number becomes that bar. This replaces the row of summary stats — one number at a time, user's choice.
4. **Colour carries meaning.** Each pillar owns a colour (MOVE mint, SWEAT coral, FUEL amber, RESET violet) used consistently, so the app is readable at a glance without labels.
5. **Earned things are revealed, not listed.** Locked badges show the requirement; the flavour text only appears once unlocked.

## The three pillars

Steps alone are a narrow picture of health. The front page tracks three things, shown as three rings:

| Pillar | Measures | Source |
|---|---|---|
| **Move** | Steps and verified workout sessions | Watch pedometer, GPS, heart rate |
| **Eat** | Meals logged with in-app photo | User capture, verified |
| **Sleep** | Duration and, more importantly, bedtime consistency | Watch, overnight |

### Consistency multiplier — one number, streak-weighted

Applied to the monthly total, shown once, **resets on the 1st with the points**.

```
multiplier = 1 + activeBonus + streakBonus       (capped 2.0x)
activeBonus = 0.30 · min(1, activeDays / 24)     ← milder
streakBonus = 0.70 · min(1, streakDays / 21)     ← stronger
```

**Streak is worth more than twice as much as active days** — 1.7× from streak alone vs 1.3× from active days alone. Twenty scattered active days is a burst-and-gap pattern; twenty *consecutive* days is a habit, and habit is what produces a health outcome. Active days still count so a broken streak doesn't take the whole multiplier with it.

Full marks at 24 active days and a 21-day streak, not 30 — one missed day must never make the month feel already lost.

### Streaks — celebrated at both levels

**Individual streak:** consecutive days hitting goal, with earnable freeze days. Shown on Today and Clans, shareable to WhatsApp.

**Clan streak:** consecutive days where **≥60% of the clan** hit goal — deliberately not 100%. Requiring everyone turns one person's rest day into a group failure and makes them the target of blame, which is the opposite of the intent. A 60% threshold means the group carries individuals, rather than individuals endangering the group. Records are marked, and the clan streak is the most shareable artefact in the app.

### Score weighting

Each pillar is normalised to 0–100, then weighted into a single daily score out of 100:

| Pillar | Weight | Scored on |
|---|---|---|
| ❤️ **Heart** | **70%** | Verified session points + capped everyday movement |
| 🧠 **Mind** | **20%** | Bedtime consistency (never duration) |
| 🌿 **Soul** | **10%** | Meals logged, in-app capture, max 2/day |

Workouts dominate because they're the highest-effort and best-verified signal. Meals are a nudge, not a lever — 10% is enough to encourage the habit without making a photo worth gaming.

**⚡ Health Points = Heart + Mind + Soul.** The only score in the app. Read over two windows: **this month's** total drives the leaderboard and resets on the 1st; **this year's** total drives your tier and resets 1 January.

**Tiers: 🌱 Rookie → ⚡ Regular → 🔮 Rare → 🔥 Epic → 👑 Mythic.** That is the entire progression system — no leagues, no divisions, no numbered levels, no promotion zones. Tier shows on every leaderboard row.

| Tier | Year HP | ≈ good days | ≈ days/week |
|---|---|---|---|
| 🌱 Rookie | 0 | — | everyone starts here |
| ⚡ Regular | 2,500 | ~38 | ~0.7 |
| 🔮 Rare | 7,000 | ~108 | ~2 |
| 🔥 Epic | 14,000 | ~215 | ~4 |
| 👑 Mythic | 24,000 | ~369 | ~7 |

Thresholds are **the same for every age band** — a perfect day is 100 HP at every age, so the same tier means the same consistency at 25 or 65. Age-specific thresholds would re-introduce the unfairness age-scaled targets exist to remove.

**Clan Health Points** are the clan members' Health Points summed. Clans cap at 50 members, and are shown with per-member average alongside the total so a small sharp clan can see it outperforms per person.

### The canonical implementation

All of the above lives in **one module, `src/data/scoring.ts`**, which is the only place a pillar weight, a point budget or a scoring curve may be defined.

This is worth stating because it was not true for most of Phase 1. There were two incompatible implementations: the designed inverted-U curve in `ageTargets.ts` — which nothing ever called — and a linear ramp with a hard cap in `mockData.ts`, which is what the app actually rendered. The anti-overexertion guardrail had therefore never run. The 70/20/10 split was separately declared three times, and Mind's budget (20) disagreed with its own maximum (15), leaving five points permanently unreachable.

```
Health Points (day) = Heart + Mind + Soul,  max 100

  Heart  0–70   steps vs age-scaled target, inverted-U curve
  Mind   0–20   bedtime consistency, never duration
  Soul   0–10   in-app meal photos, 5 each, 2/day
```

`MEAL_DAILY_CAP` is *derived* from Soul's budget rather than asserted separately, so the two can never drift apart again.

### Age bands — the ideal day, not the maximum day

Targets scale with age, and points stop accruing at the target. This is grounded in [Paluch et al. 2022](https://www.thelancet.com/journals/lanpub/article/PIIS2468-2667(21)00302-9/fulltext): mortality benefit **plateaus** at ~8–10k steps/day under 60 and ~6–8k at 60+, so rewarding unlimited volume rewards effort that has stopped producing health benefit.

| Band | Steps | Active min | Sessions | Sleep |
|---|---|---|---|---|
| 10–17 *(not open for signup)* | 12,000 | 60 | 1 | 9–11h |
| 18–29 | 10,000 | 43 | 2 | 7–9h |
| 30–44 | 9,000 | 36 | 1 | 7–9h |
| 45–59 | 8,000 | 30 | 1 | 7–9h |
| 60+ | 7,000 | 30 | 1 | 7–8h |

Steps from Paluch; active minutes from [WHO 2020](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC7719906/); sleep hours from the [AASM/SRS consensus](https://aasm.org/seven-or-more-hours-of-sleep-per-night-a-health-necessity-for-adults/) (guidance text only — sleep is still scored on consistency, never duration, at every age).

**A perfect day is worth 100 points in every band.** A 60-year-old hitting 7,000 steps scores exactly what a 25-year-old hitting 10,000 does. Age changes the target, never what a good day is worth — otherwise older users can never compete and the bands are cosmetic.

**Deviation in either direction earns less.** The curve is an inverted U with a flat top:

```
r = steps / target                k = age-dependent penalty rate

r <  1.00        →  points = B · r                     (building)
1.00 ≤ r ≤ 1.25  →  points = B                         (ideal — full marks)
r >  1.25        →  points = B · (1 − k·(r − 1.25))    (overreaching)
                    floored at 0.5·B
```

k rises with age (0.25 at 18–29 → 0.70 at 60+) because recovery capacity falls and injury risk rises. A 2× day scores 57/70 at 25 but only 35/70 at 65. Three softenings: the top is a *band* not a knife-edge; the penalty floors at half so a big day never scores worse than sitting still; and **registered event days waive it entirely**, so a marathon or a clan park walk isn't punished.

### Athletes — the target follows your real training load

The curve above is right for almost everyone and badly wrong for the fittest. A marathon build is 12–16 weeks at 2–3× normal volume, so **every training day would decay to the 50% floor** — the app would punish its strongest users for a hundred days, then award full marks on the one day they race. The event-day waiver covers race day only; it was never a training-block answer.

The fix keeps the guardrail and moves the centre of it:

> **If your own 28-day rolling average already exceeds the age-scaled target, that becomes your target.**

The inverted U then applies around your real baseline. An elite averaging 25k/day sits at r ≈ 1.0 and earns full marks; a beginner who jumps to 25k is still measured against their own ~8k baseline and still gets the guardrail. **Nothing is self-declared**, so there is nothing to game — the raised target is earned by having actually done the work for four weeks.

A **ramp cap of 10%/week** (the standard running-coaching rule) bounds how fast that baseline may climb, so a sudden fortnight of enormous days cannot fast-track anyone into a permanently inflated target. The daily anti-cheat cap scales with the personal target too, so a genuine 30k/day athlete isn't flagged as implausible.

The app also tracks **acute:chronic workload ratio** (last 7 days ÷ last 28) with the established 0.8–1.3 safe corridor — below is detraining, above ~1.5 is the injury danger zone. This is the same inverted-U shape as the scoring curve, which is a good sign the model matches the sports science rather than fighting it.

**Leaderboards split by age band** as well as by zone, so you see yourself against your peers.

**Height and weight** are optional at signup and do exactly one thing: an effort multiplier (0.95–1.10) that *lowers* the step target for heavier users, since the same distance is more work. Indian BMI thresholds (overweight 23.0, obesity 25.0) rather than international ones. **The app never shows a BMI, a weight category, or any judgment derived from them** — see `PRODUCT-NOTES.md` for the research behind that rule.

**Signup is 18+.** The 10–17 band is modelled but registration is blocked: India's DPDP Act requires verifiable parental consent for under-18s and separately prohibits tracking, behavioural monitoring and profiling of children. Opening it needs a consent flow, minors excluded from leaderboards, BMI-for-age percentiles, and legal review — not just a changed constant.

**Sleep is scored differently from the other two, on purpose.** Points come from **bedtime consistency (max 20/day — Mind's full budget), never duration**, and can never be negative. You can decide to walk; you cannot decide to sleep well. Scoring sleep duration punishes people for insomnia, illness, a new baby, or a night shift — and tracking that punishes bad sleep measurably worsens sleep (orthosomnia). Consistency is the part a person can actually influence.

There is also no sleep leaderboard, and sleep never appears on a prize board.

---

## Build in phases

Two very different halves: a UI/UX half (screens, leaderboards, badges — fast to build and change) and an infrastructure half (accounts, backend, real watch data, prize logistics — slow, and expensive to redo if the design shifts underneath it). Build the first against fake data before touching the second.

- **Phase 1 — App & UI** (current) — all screens with mock data, running in Expo Go. No backend, no accounts, no real watch sync. Get the experience right while changes are cheap.
- **Phase 2 — Real data** — accounts, backend, ranking computation, HealthKit + Health Connect, anti-cheat.
- **Phase 3 — Pilot & rewards** — small real user group, non-cash rewards, iterate on real behavior (including how people try to cheat).

**One deliberate exception: local storage security and Google Drive backup.** The profile (name, area, goal, notification setting — the one thing Phase 1 actually persists) is encrypted at rest via the device Keychain/Keystore, and can optionally be backed up to the user's own Google Drive and restored on a second device. This isn't "our backend" — no server, no accounts system, just OAuth straight to storage the user already owns. See `PRODUCT-NOTES.md` for why, and `../GOOGLE_DRIVE_SETUP.md` for the one-time setup (a Google Cloud project plus a custom EAS development build, since Google no longer allows sign-in from Expo Go).

---

## Gamification: v1 vs. later

The design problem being solved: with a pure "most steps wins, top 3 win prizes" model, the same few ultra-active users win every cycle and everyone else churns within two weeks. Most of the v1 mechanics exist to keep mid-pack users in a race they can actually win. Rationale in `PRODUCT-NOTES.md`.

### In v1 (build these now)

| Mechanic | What it does |
|---|---|
| **Age-band + area boards** | You are ranked against people in your own area *and* your own age group, each on a target scaled to their age. Replaced the old ~30-user league/division system: the promotion/demotion machinery was a fourth competing answer to "how am I doing?", and age banding achieves the same "winnable race" goal without it. |
| **Streaks + streak insurance** | Consecutive days hitting goal, with 1–2 earnable freeze days a month. Rewards habit over heroics. The insurance is not optional — one lost day nuking a 60-day streak makes people quit outright. |
| **Tiered badges** | Rookie → Mythic rarity across 95 badges, front-loaded so a new user clears many on day one and difficulty climbs as the count falls. |
| **Character badges** | Early riser, weekend warrior, monsoon walker, explorer (5+ pincodes). The odd ones get screenshotted and shared. |
| **Percentile framing** | Show "top 12% in your area" alongside raw rank. Achievement reads better than failure. |
| **Improvement leaderboard** | Parallel board ranking % above your own 30-day average, so a 4k/day user can beat a 20k/day user. |
| **Monthly reset** | Health Points for the leaderboard reset on the 1st. Stops one user permanently owning the board and keeps it winnable for anyone joining mid-month. |
| **Daily cap (~25k)** | Steps counting toward rankings are capped. Discourages overexertion *and* removes the payoff for spoofing huge numbers. |

### Later (Phase 2/3 — designed for, not built yet)

Neighborhood-vs-neighborhood team totals · double-point windows during low-activity hours · themed challenge weeks · milestone jackpots · surprise reward drops to random active users · consistency multipliers.

---

## Two tiers of participation

This is the core structural decision of the product.

| Tier | How steps arrive | Counts toward |
|---|---|---|
| **Passive** | Steps synced from watch/phone in the background | Streaks, tier, area + age-band boards, badges |
| **Verified** | Workout recorded start-to-finish inside the app, with heart rate sampled throughout | **Everything above, plus monthly and annual prize rankings** |

Passive users get a full, satisfying app. Prizes are reserved for verified sessions, because a recording the app controlled from start to finish is dramatically harder to fake than a step total that simply appears afterwards.

**Session data captured:** type (walk/run/cycle), duration, steps, average and max heart rate, a GPS route trace, and a points total.

**Distance cross-check.** Every outdoor session produces two independent distance measurements — one derived from step count × stride length, one from the GPS trace. They must agree within ~15% for the session to pass. This is the strongest single anti-cheat signal available: a shaken phone generates steps with no GPS movement, and GPS spoofing generates distance with no plausible step cadence. Faking a session now requires defeating both sensors coherently and at the same time.

Sessions with no GPS (treadmill, indoor track, tunnel, permission denied) are **not** treated as cheating — they're accepted at base rate and simply can't be cross-checked. Punishing indoor exercise would be both wrong and easy to resent.

Cycling has no meaningful step count, so GPS is the sole distance measure there.

**Points model — deliberately explainable:**

- 1 point per minute of verified active time
- 2× while heart rate is in a moderate-or-higher zone
- Session must be started *and* ended in the app

**VO₂ max and resting heart rate** are displayed as context on the Sessions screen, read from the watch (Apple "Cardio Fitness", Samsung/Garmin VO₂ max) — never typed in by the user. A self-entered fitness number is unverifiable and would undercut the entire point of verified sessions. They are shown for motivation and are explicitly **not** part of ranking or scoring.

## All-day movement

Movement outside workouts counts too — most people's daily activity is commutes, errands, and stairs, not sessions.

**Mechanism: read, don't record.** HealthKit and Health Connect already log steps continuously at OS level from the watch and phone. The app reads that history retroactively, hour by hour. There is deliberately **no** all-day live session:

- Continuous GPS and heart-rate sampling drains most phones in a few hours
- iOS suspends and terminates long-running background apps regardless
- "Always" location permission is heavily scrutinised in App Store review and needs strong justification
- None of it is necessary — the OS already has the data

An optional **continuous GPS** toggle exists in Settings for users who want full-day route detail, clearly labelled with its battery cost and off by default.

**Presentation:** a 24-hour bar chart on Today, with each hour split into workout steps (bright) and everyday steps (dim), plus the day's totals and a prompt when several near-still hours stack up.

**Scoring:** everyday movement earns points at **0.25× the session rate, capped at 30/day**. It counts — but passive data has weaker provenance, so it must never be able to outweigh a verified session on a prize board.

## Social: community, co-workouts, feed

Named **community**, not friends — in a geography-based app most of the people you compete with are neighbours you haven't met, and "friends" sets the wrong expectation for a request from a stranger two streets away.

### Community and co-workout bonus

Sessions done together earn **+20%**, up to **3 friends** per session.

**Proximity verification is mandatory, not optional.** Both sessions must overlap by **≥10 minutes** and stay within **150m** of each other. Without this, "workout together" becomes the single easiest exploit in the app — two friends in different cities tapping start at the same time. GPS proximity plus time overlap makes the claim as hard to fake as the sessions themselves.

Group size is capped at 3 to stop large groups farming a compounding bonus.

### Clan events + geofenced check-in

Clans schedule real-world events: group runs, walks, rides, and **clan dinners**. Each has a venue, coordinates, a time window, and a check-in radius (50–1000m, default 150m).

**Check-in is the strongest verification in the product.** Several independently attested devices agreeing they were in the same place at the same time is *mutual attestation* — faking it requires physically colluding devices, which is a different order of effort from spoofing a step count. It's also the only credible way to verify a **community meal**, which photo checks handle poorly.

Validation runs server-side in a trigger: distance is computed with haversine, the window opens 30 minutes before and closes 30 minutes after, and the client never decides whether its own check-in counts.

Event attendance earns a **group bonus (20–30%)**.

**Maps: deep links, not an embedded SDK.** Tapping the venue opens Google Maps or Apple Maps natively (`geo:` on Android, `maps://` on iOS, web Google Maps as fallback). No dependency, no API key, no billing account, and it works in Expo Go today. The native app is also just better for directions — live traffic, transit, saved places. An embedded map needs `react-native-maps`, a development build, and Google Maps Platform billing; defer it until there's a reason beyond decoration.

### Rewards — top 3 pick one of three

Prizes are **shown in the app before you've won**, with the choice visible. Knowing exactly what's on offer, and that you get to choose, pulls harder than a vague "win rewards" — and choice makes a modest reward land better than a larger one imposed. It also avoids shipping shoes nobody wanted.

| Place | Example options |
|---|---|
| 🥇 Champion | Running shoes (₹8k) · watch band set · ₹8,000 voucher |
| 🥈 Runner-up | Fitness gear bundle · nutrition hamper · ₹4,000 voucher |
| 🥉 Third | Engraved bottle · running socks · ₹2,000 voucher |

**Clans win too.** The top clan picks a group reward — dinner for the clan, race entries, or custom kit. Shared by everyone, not just the top scorer, which is the point of ranking clans at all.

**Clan standings rank on participation rate, not total volume** — otherwise the biggest clan always wins, and a 50-person clan would beat a committed 20-person one by headcount alone.

All rewards remain **non-cash** pending legal review. Every claim passes **manual review before shipping**.

### WhatsApp sharing — replaces the in-app feed

**The in-app feed is cut.** Communities already talk on WhatsApp; an in-app feed competes with that and loses, while adding a full moderation obligation.

**Reactions are built; comments are not.** A fixed four-emoji set (👏 🔥 💪 🎉) sits on friends, family and clan members, capped at 3 per person per day. This does not re-open the decision above, because there is nothing to moderate — the vocabulary is four symbols chosen at build time, and all four react to *effort*, so none of them can be read as a comment on a body or an appearance. Free-text comments would be different in kind: user-authored content attached to another person's health data, which is exactly the obligation this section was written to avoid. If someone adds a text input to reactions, that is the line, and it needs the moderation answer first.

**Event links.** Every clan event has a share button that hands the OS share sheet a readable card plus a `steprank://event/<id>` deep link — the same share-out-not-read-in shape as the clan invite. Following one opens the event, and `canCheckIn()` decides whether the visitor may actually join or is only looking: a 'nearby' event admits any clan in the zone, a 'community' event says plainly that it's for the host clan. Everyone still earns their own points into their own clan's total; a shared event means more people in the park, never merged standings.

**What WhatsApp's API actually allows (checked Aug 2026):** a Groups API exists on the Cloud API, but groups are capped at **8 participants**, require an **Official Business Account (green tick)**, and can only be operated in groups the business itself created. Reading a user's existing group is impossible — end-to-end encryption — and unofficial scraping libraries violate WhatsApp's terms and get numbers banned.

So the integration is **share-out, not read-in**: the app composes a card and hands it to the OS share sheet. No API, no per-message cost, no green-tick requirement, works with a 200-person group.

**Verification inverts, and gets easier.** We don't verify the post — we verify the **activity**. A share card can only be generated from data that already passed session verification, so anything shared is authentic by construction.

**Points come from the activity, never from posting.** Posting is unverifiable and rewarding it would just produce spam. What *is* measurable is the result: shared cards carry a deep link, and a **referral that converts earns 25 points**. Reward the outcome, not the gesture.

Outbound 1:1 WhatsApp digests (weekly clan recap) are possible via Business API template messages if wanted later — that path is officially supported and doesn't need groups.

### Live sessions

Streaming a session live earns **+15%**. Constraints, all of them safety-driven:

- **Community scope only.** Never public, never area-wide, never discoverable by strangers.
- **No precise location shown**, ever, during or after a stream.
- Live streams are **opt-in per session**, never a default.
- Recording is retained briefly for moderation review, then discarded.

**Why the constraints are tight:** live-streaming a workout broadcasts your real-time physical location to whoever is watching. For someone running alone — and disproportionately for women — that is a stalking and physical-safety risk, not a privacy nicety. Restricting to a mutual community and stripping precise location is the minimum bar.

**Live video is also the hardest moderation problem there is** — nothing can be pre-reviewed, and harm happens in real time. This is a Phase 3 feature at the earliest, and it needs streaming infrastructure, per-minute delivery cost, and live moderation capacity before it ships.

**This makes StepRank a UGC platform, with hard requirements before submission:**

| Requirement | Source |
|---|---|
| Content filtering for objectionable material | App Store Guideline 1.2 |
| In-app reporting on every post | Guideline 1.2 |
| Blocking abusive users | Guideline 1.2 |
| Published EULA / terms | Guideline 1.2 |
| Act on reports within 24 hours, remove content and eject the offender | Guideline 1.2 |
| Age rating raised, since UGC is present | Both stores |

Apps are routinely rejected for missing these. The report/block affordance is built into every post from the first version — not retrofitted.

**Route privacy — a genuine safety issue.** Shared routes reveal where people live. Strava's global heatmap famously exposed the layout of military bases, and route start points reveal home addresses generally. Requirements:

- Route start and end points are **obscured by default** (privacy radius around home)
- Exact routes are never shown to non-friends
- Area suggestions use zone/pincode only, never precise location

**Tone guardrail:** the feed celebrates effort and consistency, not bodies or aesthetics. No body metrics, no weight, no before/after photos, no leaderboard of appearance. Fitness social feeds slide into appearance comparison easily, and that's a health risk, not just a vibe problem.

## Meal logging

Small bonus points for photographing meals. **5 points each, maximum 2 per day** — roughly 5% of what a session earns.

**The cap is the security model.** Photo verification will never be airtight, so the economics carry the weight: cheating a meal photo has to be worth less than the effort of cheating it.

**Verification stack, ordered by how much it actually protects:**

1. **In-app camera capture only — no gallery uploads.** Kills the most likely attack outright: downloading a stock photo. Same principle as verified sessions.
2. **Device attestation** — iOS App Attest / Android Play Integrity. Proves the photo came from the genuine app on a real device, not a script or emulator. The strongest cryptographic control available here.
3. **Perceptual hashing** — catches the same photo submitted twice, by the same user or across users. This is the attack people actually use.
4. **Capture-to-upload delay** — photos captured in-app and uploaded seconds later. Long gaps get flagged.
5. **C2PA Content Credentials** — if credentials explicitly declare AI generation, reject. Useful positive signal, **worthless negative one**: manifests are stripped by most upload and re-encode paths, and any screenshot removes them. Absence of credentials means nothing.
6. **Human review** — only for users in prize contention.

**Explicitly not doing: general-purpose AI image detection.** Detectors score 94–97% in lab conditions and drop below 50% on real-world screenshots and compressed uploads. At scale that means falsely accusing honest users, which costs more trust than the cheating it prevents.

**Health guardrails — non-negotiable:**

- Points are **additive only**. There is no penalty, no "unhealthy" classification, no way to lose points from food.
- No calorie counts, no macro tracking, no scoring or grading of meals.
- Meals never feed streaks — a missed meal log must never break anything.
- Cap is low and daily, so there is no incentive to log obsessively.

## Sync and the daily close

Three separate mechanisms, deliberately:

| When | What | Why |
|---|---|---|
| **App opened** | Read today's hourly data from HealthKit / Health Connect | Free, unthrottled, no background permission. Keeps Today accurate. |
| **Once a day, background** | `HKObserverQuery` with `.daily` frequency (iOS) / periodic `WorkManager` job (Android) | Keeps streaks and notifications correct for users who don't open the app. |
| **00:00 IST, server-side** | Backend finalises the day and computes rankings | The only reliable clock. |

**The daily close happens on the server, not the phone.** iOS does not let an app schedule execution at a chosen time — background delivery fires when new data arrives, and step data is batched and throttled. A phone-side midnight job would silently miss for users whose phone was off, in airplane mode, or out of signal. The backend closes the day at 00:00 IST from whatever has been uploaded.

**Grace window: late data is accepted until 03:00 IST**, then rankings lock. Without this, an honest user whose phone was off overnight gets a zero. After the window, the day is immutable — needed so leaderboards can't be retroactively rewritten.

**Android note:** Google Fit APIs are deprecated — closed to new signups since May 2024 and supported only through end of 2026. Health Connect is the only viable path, and there is no automatic data migration for users coming from Google Fit.

## Geography

Pilot competes at **zone level — North, East, South, West Bengaluru**. Pincode is captured at onboarding from day one, so per-pincode boards can be switched on later without re-onboarding anyone. Zones first because a pincode board with eleven people in it isn't a competition.

Prize boards are **monthly and annual**, per zone. Daily/weekly boards remain area- and age-band-based, and stay non-prize.

## Phase 1 screens (mock data)

1. **Onboarding** — name, area/pincode (which maps to a zone), avatar. No real auth yet.
2. **Today** — three pillar rings (Move / Eat / Sleep) as the hero, then sleep detail, hourly movement, tier progress, your rank, streak with freeze days, and prize eligibility.
2b. **Sessions** — start/stop a recorded workout with live timer and heart rate; session history with points; VO₂ max and resting HR; plain-language points rules.
3. **Leaderboard** — opens with answers, not filters: your rank and your clan's rank side by side, your HP broken into Heart/Mind/Soul, then the individual board defaulting to **your area + your age band** (pickers below it, not above), then **All Stars** (every area, every age), then the **clan board**. See "Leaderboard structure" above for the full ordering and rationale.
4. **Improvement board** — ranked by % above personal 30-day average, so a 4k/day user can beat a 20k/day user.
5. **Profile** — identity, tier progress, ranged stats (month/year/all-time) with period deltas, personal records, badge case, month-by-month history.

   **Period deltas are pace, and gains only.** The comparison is HP *per day*, because the current month is nearly always partial — 16 days measured against a full 31 reports the calendar, not the person (raw totals say −58% where the real change is −19%). And a month that went down renders nothing at all: no arrow, no grey, no muted styling. A shortfall is usually a holiday, an illness, or a fortnight where work won, and this app does not report those back at people. Months that improved carry a ▲ in the month-by-month list; months that didn't carry no mark.
6. **Badges** — a grid of 95 medals grouped by rarity, with a progress bar on every badge and a detail screen giving the concrete steps to earn it. Shareable.
7. **Settings** — daily goal, area, notifications toggle (non-functional in Phase 1), backup & sync (Google Drive, connect/back up/restore), rules/fair-play link, about.

## Design notes for Phase 1

- Streak state and tier progress should be visible on the Today screen — they're the reasons people open the app daily.
- Never render a rest day as a failure state. Neutral, not red.
- **The coach speaks once, or not at all.** One nudge on Today, dismissible, in-app only. Rest outranks every other suggestion — a long streak plus a heavy week gets "take a day", never "you're nearly there". Silence is the common, correct output; a coach that speaks every session is the nagging failure mode. Tone follows the weather line's precedent: information the person can act on, never exhortation.
- Mock data should include a realistic spread: some users far ahead, the user themselves mid-pack. Designing against fake data where the user is #1 hides exactly the retention problem this design exists to solve.

## Activities and events

Thirteen activity types earn **bonus Health Points** on top of the movement itself, each with a monthly cap and watch-verified signals.

| | Bonus | Cap/month |
|---|---|---|
| Park walk 🌳 (clan event) | 15 | 12 |
| Yoga 🧘 / Zumba 💃 | 20 | 12 |
| Strength 🏋️ / Swim 🏊 | 25 | 10 |
| Group ride 🚴 (clan event) | 25 | 8 |
| 5K / 10K / 15K 🏃 | 40 / 60 / 80 | 4 / 3 / 2 |
| Half marathon 🎽 | 120 | 2 |
| Marathon 🏅 | 200 | 1 |
| Triathlon 🏆 | 250 | 1 |
| Ironman ⚡ | 400 | 1 |

**Caps do double duty.** They stop event-stacking becoming the whole game, and for the long events the cap *is* the health advice — endurance races need weeks of recovery. Endurance caps tighten with age (×0.75 at 45–59, ×0.5 at 60+), applied to frequency only, never to points earned.

**Overall ceiling of 600 bonus HP/month** (~20% of a perfect month), so events feel worth doing but never beat simply showing up daily. Capping out still counts as movement — only the bonus stops.

**Nothing is self-reported.** Each activity declares required watch signals (GPS distance, heart rate, duration, cadence, elevation, event check-in). Missing any = unverified = no bonus.

**95 badges** now cover every activity: yoga ladders, dance, strength, swim, each race distance, triathlon and Ironman, plus community ones (Park Life, Sunrise Club, Good Neighbours for allied-clan events, Relay Team).

## Clans

**One group concept, one word.** This section previously described two — a ranked geographic "Community" and many unranked interest-based "Clans" — and the distinction was the single hardest thing in the product to explain. Clans are **deleted**. The clan is the only group.

> The types in code still say `Community`; the UI says Clan everywhere via `CLAN_WORD`. That indirection is deliberate — the word is a product decision and should be changeable in one place.

| | 🏘️ **Clan** |
|---|---|
| How many | Exactly **one** |
| Based on | Where you live (one pincode) |
| Ranked? | **Yes** |
| Size | Up to **50 members** |
| Leaving | 14-day switch cooldown |
| Example | "Prestige Lakeside Walkers" |

**One clan, because it competes.** Your points land in exactly one clan's total, so the clan board is an honest read on that group's habits — not on how many groups its best walkers joined.

**Clan Points are cumulative**, not averaged — the sum of members' monthly HP. The 50-member cap bounds the size advantage, and a cumulative total gives clans a reason to recruit. Average HP per member is shown alongside, so a small sharp clan can still show it punches above its weight.

**Purging doesn't help.** The per-member figure divides by the *peak* roster that month, so removing low scorers on the 29th moves nothing.

**Roles:** owner (creator, unremovable, sole appointer of admins) → admin (invite, remove members, create events; deliberately cannot remove other admins) → member.

**Events carry an audience** — `community` ("just us") or `nearby` (open to other clans in the zone). That single choice replaced the old two-clan alliance handshake, which required negotiation, a pending state and an extra screen to achieve the same outcome.

**Clan streak** = consecutive days where **≥60% of the clan** hit goal — deliberately not 100%. Requiring everyone turns one person's rest day into a group failure and makes them the target of blame, which is the opposite of the intent. A 60% threshold means the group carries individuals, rather than individuals endangering the group.

## Subscription

Provisioned now, switched off. Free for everyone while StepRank is under **1,000 members** — that's a commitment to early users, who already carry the risk of an unproven app. After that, **StepRank Plus at ₹499/year**.

**Money never buys competitive advantage.** No point multipliers, no prize eligibility, no leaderboard boost, no tier acceleration, no extra communities. The open zone and age-group prize boards are entirely unaffected by whether someone pays.

Plus sells depth and goods only — full history, deeper trends, data export, badge showcase, early event sign-up, and a **member kit** (steel bottle, tee, reflective band) posted to every subscriber.

**Included, not awarded.** Every subscriber gets the kit — no ranking, no draw. "Top 50 subscribers win a bottle" was considered and rejected: ranking subscribers for goods is paid entry to a prize competition, the same Prize Competitions Act territory already blocking cash prizes. Founding-member scarcity is by **join order** (first 500), never by performance. Beyond wrecking the fairness the whole scoring design exists to create, paid advantage toward real prizes drifts into Indian gambling regulation, which is already why cash prizes are blocked. See `PRODUCT-NOTES.md`.

## Explicitly out of scope for Phase 1

Real accounts/login · backend and ranking computation · real HealthKit/Health Connect data · anti-cheat · payments · prize fulfillment · push notifications · team/neighborhood competition · cash prizes (blocked pending legal review — see `PRODUCT-NOTES.md`).

(Google Drive backup of the profile is *not* on this list — it's a narrow, explicitly-requested exception; see "Build in phases" above.)

## Deferred decisions (working assumptions)

Pilot area within Bengaluru rather than city-wide · free to join · non-cash rewards in v1, physical prizes (e.g. shoes) later · HealthKit + Health Connect, no Samsung SDK partnership. All revisitable — see `PRODUCT-NOTES.md` for reasoning and open questions.
