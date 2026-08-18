# StepRank — Product Notes

Running record of decisions, rationale, and design thinking. Companion to SPEC.md (which describes *what to build*); this file describes *why*, and holds ideas not yet scheduled.

Last updated: 16 Aug 2026

---

## The concept

Gamified health competition, starting with daily step counts pulled from smartwatches. Rankings are geographic — by pincode — starting with Bengaluru, expanding across India. Daily, weekly, monthly, and annual leaderboards. Top performers earn rewards. The point is to make being healthy competitive and fun.

## Decisions locked

| Decision | Choice | Notes |
|---|---|---|
| Rewards in v1 | **Non-cash** | Badges and recognition first. Physical prizes (e.g. good running shoes) later — will need winners' shoe size and shipping address. |
| Cash prizes | **Not without legal review** | Contests with cash prizes touch gambling regulation in India; Karnataka has a history of aggressive enforcement. Hard requirement, not a preference. |
| Build order | **UI first, on fake data** | Leaderboards and watch sync need real infrastructure that's slow to iterate on. Get the experience right while changes are still cheap. |
| Watch support | **HealthKit + Health Connect** | Covers Apple Watch and most Galaxy/Wear OS watches. A dedicated Samsung SDK partnership adds weeks with no guaranteed approval — skip for now. |
| Rollout | **Small pilot first** (assumed) | A handful of Bengaluru pincodes, not the whole city on day one. Smaller blast radius for bugs and cheating. Revisit anytime. |
| Monetization | **Free in v1** (assumed) | No payment processing until the concept is proven. Revisit anytime. |
| Local data storage | **Keychain/Keystore, not plain AsyncStorage** | The profile is small but includes name and area — worth encrypting at rest for close to no extra effort. See "Storage and Google Drive backup" below. |
| Multi-device sync | **User's own Google Drive, not our backend** | The user explicitly asked for this ahead of Phase 2. Scoped narrowly so it doesn't become a real backend by accident — see below. |

---

## Anti-cheat

**Why this is central, not a later patch:** the moment anything is at stake — even reputation — step counts become worth faking, and they're trivially fakeable. Prior art: StepBet detects phone-shake signatures and disqualifies players; Upkeep combines GPS plausibility, step-pattern anomaly detection, and heart rate; STEPN had to retrofit anti-spoofing after large-scale abuse.

### Attack vectors

- Mechanical spoofing — phone on a drill, pendulum, or ceiling fan. Note even cycling can fool step counters, since wheel rotation mimics step cadence.
- GPS spoofing — especially relevant here, since rankings are pincode-based.
- Injected/edited health data — manually inflated entries or third-party apps writing fake records into Apple Health / Health Connect.
- Multi-accounting — one person running several accounts to dominate a board or farm rewards.
- Shared/borrowed watches — someone else wears it for the day.

### Defenses, cheapest first

1. **Prefer signed, watch-originated data.** HealthKit records carry provenance metadata identifying the writing app, and can include a cryptographically signed copy when written by a trusted device. Trust signed watch records over unsigned phone-accelerometer data. Filters out most cheap attacks on its own.
2. **Plausibility thresholds.** Cap steps/minute, flag physiologically implausible daily totals, inspect intra-day distribution — real walking is bursty; spoofed data often arrives suspiciously uniform.
3. **Cross-signal checks.** Steps vs. GPS distance. Steps vs. heart rate (high steps + flat HR is a tell).
4. **Account integrity.** Phone/OTP verification, one account per verified device/watch where feasible, flag accounts with near-identical step patterns.
5. **Manual gate before any reward ships.** ← most important for v1. Leaderboards stay live for engagement, but no reward goes out without review of the winner's history. Since physical prizes already require collecting a shipping address and shoe size, that's a natural moment to also request a Health-app screenshot or short video of the watch mid-walk.
6. **Weight tenure.** A brand-new account posting a freak record on day one gets flagged, not celebrated.
7. **Published rules, ban policy, and user reporting.** Cheap; it's what Strava leans on for KOM disputes.

**Minimum viable set for Phase 2:** #1 + #2 + #5. Add the rest once the pilot shows what real cheating actually looks like here.

---

## Verified sessions — the anti-cheat backbone

**The decision:** users can participate passively (steps synced from a watch), but only workouts *started and ended inside the app* count toward monthly/annual prizes.

**Why this is the right call:** a step total arriving in HealthKit after the fact has weak provenance — it could come from a spoofing app, a shaken phone, or a manual entry. A session the app recorded start to finish is a continuous, timestamped stream of steps, distance, and heart rate that the app itself controlled. Faking it requires defeating live sensor sampling rather than writing a number into a database. It also cleanly separates casual users from prize contenders without banning anyone.

**GPS cross-check — the strongest signal in the system.** Each outdoor session yields two independent distance figures: steps × stride, and the GPS trace. Requiring them to agree (~15% tolerance) defeats the two most common attacks simultaneously, because they fail in opposite directions:

| Attack | Steps | GPS | Caught by |
|---|---|---|---|
| Phone on a drill / shaken | High | ~0 km | Huge variance |
| GPS spoofing app | ~0 | High | Huge variance |
| Cycling counted as walking | Inflated | High | Variance + HR profile |

To beat this, a cheater has to fake step cadence *and* a plausible GPS track *and* a matching heart-rate trace, coherently and in real time. That's a materially different class of effort than editing a number in Health.

**Tolerance is a tuning problem, not a constant.** 15% is a starting guess. Real GPS drifts in dense urban areas, under tree cover, and between tall buildings — Bengaluru has all three. Expect false flags. This is why flagged sessions go to review rather than being auto-rejected, and why the pilot should log variance distributions before anyone's session is thrown out.

**Missing GPS is not evidence of cheating.** Treadmills, indoor tracks, basements, and denied permissions all produce legitimate GPS-free sessions. These count at base rate and are simply not cross-checkable. Treating them as suspicious would punish honest indoor exercise — and in Bengaluru's monsoon months, that's a large share of activity.

**Maps in the app:** Phase 1 draws the route as a lightweight sketch using plain Views, so it still runs in Expo Go with no native dependency. Real map tiles need `react-native-maps` and a development build — a Phase 2 change, and one that brings API key and billing considerations with it.

**Three risks to design against:**

1. **It penalises the incidental walker.** Someone who walks 14,000 steps a day as a postal worker or commuter never "starts a session" — and they're exactly the healthy-behaviour user the app should celebrate. Mitigation: passive steps still drive streaks, tier, area + age-band boards, and badges. Only prizes are session-gated. Watch during the pilot whether this feels unfair to high-step passive users.
2. **Battery and permissions.** Continuous sampling with the screen on drains phones, and background activity permission is a common drop-off point in onboarding. Keep sessions short-friendly and explain the permission before the OS prompt fires.
3. **Sessions are not unfakeable.** A friend wearing your watch, or someone driving slowly along a route, still passes the basic checks. Heart rate and the GPS cross-check raise the bar substantially, but the manual review gate before any reward ships stays necessary. Worth adding later: speed plausibility (a "walk" averaging 30 km/h is a vehicle) and route realism (perfectly straight lines through buildings).

**VO₂ max and resting heart rate:** displayed as motivational context only, read from the watch (Apple Cardio Fitness, Samsung/Garmin VO₂ max), never typed by the user. A self-entered number is unverifiable, and letting users type it would undermine the credibility of everything else. Explicitly **not** used in scoring — VO₂ max correlates with age, genetics, and baseline fitness, so ranking on it would hand permanent advantage to the already-fit and directly contradict the improvement-over-volume principle.

**Points model** kept to two rules (1 point per active minute, 2× in a cardio HR zone) so any user can explain their own score. Resist adding coefficients.

## All-day movement — why "read" beats "record"

The intuitive design is an all-day session the user starts in the morning and leaves running. It's the wrong mechanism, and the right one gets the same result for free.

**Why not a live all-day session:**

- Continuous GPS + HR sampling flattens most phones within hours. Users will blame the app, uninstall, and leave one-star reviews about battery.
- iOS aggressively suspends and kills long-running background apps. The session would silently die mid-afternoon and the data would be wrong anyway.
- Always-on background location requires the "Always" permission, which draws real App Store review scrutiny and needs a compelling justification.

**Why reading works better:** HealthKit and Health Connect already record steps continuously at OS level, from the watch and phone, with no cost to us. We read the day's history retroactively, hour by hour. Same data, no battery, no permission fight, no background execution.

A continuous-GPS toggle still exists for users who explicitly want all-day route detail — off by default, labelled with its battery cost, and paired with a note that everyday movement is already counted without it.

**Scoring: 0.25× rate, 30 points/day cap.** This is the important guardrail. Passive step data is exactly the weak-provenance source that verified sessions were introduced to route around. If everyday movement scored at full rate, a spoofer could out-earn an honest runner without ever starting a session, and the whole verification design collapses. The cap means passive movement is a meaningful bonus and never a strategy.

Tuning note: 0.25 and 30 are starting values. Watch during the pilot whether high-step passive users (couriers, retail staff, nurses) feel unfairly capped — they're a group worth keeping.

**Design intent of the hourly chart:** the point isn't the total, it's the *shape*. Seeing three flat afternoon hours is more actionable than seeing "6,200 steps," and it reframes the app around breaking up sedentary time rather than only grinding volume. Keep the idle-hours prompt gentle — this should read as useful, not nagging.

## Three pillars — and why sleep can't be scored like steps

Move / Eat / Sleep is a better product than a step counter: it covers a fuller picture of health, and it gives people who can't win on step volume — desk workers, older users, anyone with a mobility limit — two other places to make progress.

**But sleep is fundamentally different from the other two, and treating it the same would cause harm.**

Steps and meals are *behaviours*: you decide to walk, you decide to log a meal. Sleep is an *outcome*. You can control when you go to bed; you cannot control whether you sleep. Someone with insomnia, a newborn, chronic pain, a night shift, or ordinary anxiety cannot simply try harder.

**Orthosomnia is the specific failure mode.** Sleep tracking that people feel judged by makes sleep worse — users become anxious about their score, and anxiety is directly counterproductive to falling asleep. A leaderboard on sleep duration would manufacture this at scale.

**So the design is:**

- Points come from **bedtime consistency**, not duration — that's the behaviour a person can actually change
- Capped at 20/day — Mind's full point budget — and **never negative**. A bad night costs nothing. (The cap was 15 for most of Phase 1 against a 20-point budget, so a perfect sleeper could never reach a 100-point day. Fixed when scoring was consolidated into `src/data/scoring.ts`.)
- **No sleep leaderboard, ever.** Sleep does not appear on any prize board.
- Framing stays neutral and descriptive: show the number, don't grade it. No "poor sleep" labels, no red states, no streaks that break on a bad night.

If someone later proposes "most hours slept wins" or a sleep streak that resets, that's the line — same as the meal-scoring line. Don't cross it.

**Practical catch worth planning for:** sleep data requires wearing the watch overnight, which competes directly with charging it. Many users charge at night by habit. Expect meaningfully lower sleep-data coverage than step coverage, and make sure the app degrades gracefully — a missing sleep ring should read as "no data", never as a zero or a failure.

## One currency, five tiers

**Superseded two earlier designs**: the original Points + XP split, and then the ten named levels layered on top of leagues, divisions and promotion zones. Both failed the same test — a user could not answer "how am I doing?" in one sentence.

What's left is two numbers from one earned currency, and one four-rung ladder:

| Number | Drives | Resets |
|---|---|---|
| Health Points this month | Leaderboard, prizes | 1st of each month |
| Health Points this year | Your tier | 1 January |

**Tiers: Rookie → Regular → Rare → Epic → Mythic.** No leagues, no divisions, no numbered levels, no promotion zones. The monthly reset keeps the board winnable for late joiners; the annual reset makes Mythic mean "in great shape this year" rather than "signed up early", which is the only way an exclusive tier stays exclusive.

| Tier | Year HP | ≈ good days | ≈ days/week for a year |
|---|---|---|---|
| 🌱 Rookie | 0 | — | everyone starts here |
| ⚡ Regular | 2,500 | ~38 | ~0.7 |
| 🔮 Rare | 7,000 | ~108 | ~2 |
| 🔥 Epic | 14,000 | ~215 | ~4 |
| 👑 Mythic | 24,000 | ~369 | ~7 |

**Why these words and not Bronze/Silver/Gold/Diamond.** The app ran two medal ladders at once: Bronze→Diamond for the user, and Rookie→Mythic for badge difficulty. Two five-ish-rung scales, both drawn as medals, and the Mythic badge colour was the same gold as the Gold tier — so "I'm Gold" and "that's a Gold badge" looked related and were not. That is the same class of mistake as the Points-plus-XP split above: two systems answering overlapping questions, so neither answer is clean.

Collapsing to one vocabulary means a Rookie-tier player reads Rookie badges as their obvious next step, and a colour means one thing everywhere. The rarity words also happen to describe a tier honestly — they say how many people are up here, which is exactly what a tier reports. The tier colours are the badge rarity colours, so the two can never drift apart again.

**Thresholds are identical for every age band, deliberately.** A perfect day is 100 HP at every age, so the same tier represents the same consistency at 25 or 65. Making thresholds age-specific would quietly re-introduce exactly the unfairness the age-scaled targets exist to remove. "Days" is the framing to show users — nobody plans in annual point totals.

The "good day" used for those day counts is 65 HP, not 100. Assuming strings of perfect days is how a target stops feeling manageable.

**The colour is still the reward.** Each tier tints the whole app background. Four tiers means the shift is rarer and therefore more noticeable than it was across ten levels.

**Community Health Points** are the sum of a clan's members' Health Points. Clans cap at 100, so ranking on a raw sum would just rank by size — clans are ranked on **per-member average**, with the raw total as the headline the group celebrates.

## Age bands and the ideal-day algorithm

The brief: stop people over-exerting by defining an *ideal* daily amount per age group rather than rewarding unbounded volume.

**The evidence supports this more strongly than expected.** [Paluch et al. 2022](https://www.thelancet.com/journals/lanpub/article/PIIS2468-2667(21)00302-9/fulltext) (Lancet Public Health, 15 cohorts, n=47,471) found all-cause mortality benefit **plateaus** — around 8,000–10,000 steps/day under 60, and 6,000–8,000 at 60+. Past the plateau, additional steps bought no further longevity benefit. So "more is always better" isn't merely risky, it's not what the data says. A leaderboard that rewards raw volume without limit is rewarding something that has stopped helping the person doing it.

Targets per band, and where each number comes from:

| Band | Steps | Active min/day | Sessions | Sleep |
|---|---|---|---|---|
| 10–17 | 12,000 | 60 | 1 | 9–11h |
| 18–29 | 10,000 | 43 | 2 | 7–9h |
| 30–44 | 9,000 | 36 | 1 | 7–9h |
| 45–59 | 8,000 | 30 | 1 | 7–9h |
| 60+ | 7,000 | 30 | 1 | 7–8h |

Sources: steps from Paluch's plateaus; active minutes from the [WHO 2020 guidelines](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC7719906/) (60 min/day MVPA for ages 5–17; 150–300 min/week for adults, divided by 7); sleep from the [AASM/SRS consensus statements](https://aasm.org/seven-or-more-hours-of-sleep-per-night-a-health-necessity-for-adults/) (8–10h for 13–18, 7h+ for adults with no upper bound specified).

**Every band's perfect day is worth the same 100 points.** This is the load-bearing decision. A 65-year-old hitting 7,000 steps has had exactly as good a day as a 25-year-old hitting 10,000, and scores identically. Age changes what the target *is*, never what a good day is *worth*. Score the raw number instead and older users can never win, which makes the age bands decorative.

### The scoring formula

Deviation in either direction earns less. The curve is an inverted U with a flat top:

```
T = age-scaled step target      B = 70 (Heart's share of a perfect day)
r = steps / T                   k = age-dependent penalty rate

r <  1.00        →  points = B · r                    (building)
1.00 ≤ r ≤ 1.25  →  points = B                        (ideal band — full marks)
r >  1.25        →  points = B · (1 − k·(r − 1.25))   (overreaching)
                    floored at 0.5·B
```

| Band | k | 2× target scores |
|---|---|---|
| 10–17 | 0.60 | 39 / 70 |
| 18–29 | 0.25 | 57 / 70 |
| 30–44 | 0.35 | 52 / 70 |
| 45–59 | 0.50 | 44 / 70 |
| 60+ | 0.70 | 35 / 70 |

**k rises with age** because recovery capacity falls and overuse-injury risk rises — the same 2× day costs a 60-year-old far more than a 25-year-old. Youth is steep too: overuse injury in growing athletes is a documented harm, not a theoretical one.

Three softenings, each fixing a way the naive "penalise all deviation" version misfires:

1. **The top is a band (1.0–1.25×), not a point.** A knife-edge at exactly target would dock points for a slightly long walk to the shops and make the score feel arbitrary.
2. **The penalty floors at half the pillar.** An unbounded decline would make a big day score *worse than sitting still*, which is absurd and an active incentive to stop moving or hide data.
3. **Registered event days waive the penalty entirely.** A marathon or a clan park walk is a genuinely healthy big day; penalising it would be the algorithm overriding obvious reality. Tying the exemption to events is deliberate — event check-ins are geofenced and mutually attested, making this the hardest exemption in the app to fake, and it pushes people toward the highest-integrity activity we have.

**Watch during the pilot:** whether anyone games the floor by deliberately overshooting to bank a guaranteed 35 rather than risk a low-effort day. Unlikely at these numbers, but it's the failure mode this shape introduces.

**Sleep stays scored on consistency, not duration, at every age.** The hour ranges above are guidance text only and never deduct points. This constraint predates the age bands and survives them — see the sleep section above for why.

### The algorithm was written but never wired up

Worth recording because it is the most expensive class of bug in this codebase and it survived a long time undetected.

The curve above lived in `heartPointsFromSteps()` in `ageTargets.ts`, fully written, carefully commented, thoroughly reasoned — and **called by nothing**. What the app actually rendered was a second implementation in `mockData.ts`: each pillar normalised 0–100 against an ad-hoc target, then multiplied by a weight, with Heart derived from `thisMonthPoints / 8`. A linear ramp with a hard cap and **no overexertion curve at all**.

So for most of Phase 1 the anti-overexertion design — the whole reason the inverted U exists — had never once run. Everything was consistent on paper and wrong in the product.

Two contributing conditions, both now removed:

- **The 70/20/10 split was declared three times** (`PILLAR_POINT_BUDGET`, `POINTS[*].weightPct`, `PILLAR_WEIGHTS`). Three copies agreeing today is three copies free to disagree tomorrow.
- **Mind's budget disagreed with its own maximum** — 20 points available, 15 reachable — so a perfect sleeper could never score a 100-point day.

All scoring now lives in **`src/data/scoring.ts`**, which is the only module permitted to define a pillar weight, a point budget or a curve. `MEAL_DAILY_CAP` is derived from Soul's budget rather than asserted, so that particular drift cannot recur.

**The lesson worth keeping:** a scoring rule that isn't reachable from a screen is a design document, not a behaviour. Check the call graph, not just the constants.

## Athletes: the guardrail has to move, not switch off

The overreach curve is right for almost everyone and badly wrong for the fittest.

A marathon build is 12–16 weeks at 2–3× normal volume. Scored against a fixed age target, **every one of those days decays to the 50% floor** — the app punishes its strongest users for a hundred consecutive days, then awards full marks on the single day they race. The `isEventDay` waiver was only ever a race-day exemption; it was never a training-block answer.

The tempting fixes are both wrong:

- **Switching the penalty off for "athletes"** removes the guardrail from the exact population most at risk of overuse injury.
- **Letting users declare a training block** is self-reported, and self-reported anything becomes the first thing people game.

**The fix is to move the centre of the curve, not remove it.** If your own 28-day rolling average already exceeds the age-scaled target, that *is* your normal, so it becomes your target. The inverted U then applies around your real baseline: an elite averaging 25k/day sits at r ≈ 1.0 and earns full marks, while a beginner who jumps to 25k is still measured against their own ~8k baseline and still gets the guardrail. Nothing is declared, so there is nothing to game — the raised target is earned by four weeks of actually doing the work.

A **10%/week ramp cap** bounds how fast that baseline may climb, so a sudden fortnight of enormous days cannot fast-track anyone into a permanently inflated target. That figure is the standard running-coaching progression rule.

**This is the same shape as the sports science, which is the reassuring part.** Acute:chronic workload ratio — last 7 days over last 28 — is the established injury-risk measure, with a safe corridor around 0.8–1.3 and rising risk above ~1.5. Below the corridor is detraining, above it is spiking. That the app's scoring curve and the literature's risk curve are both inverted Us around a personal baseline suggests the model is tracking the real thing rather than an invented one.

**Open question for the pilot:** whether a personalised target makes the leaderboard feel unfair to people who *see* an athlete earning full marks at 25k while they earn full marks at 8k. The honest answer is that both had a complete day by their own standard, which is the same argument the age bands already make — but it is an argument that will need saying in the UI, not just in this file.

## BMI: what it is allowed to do, and what it is not

Height and weight are collected at signup, optional, and used for exactly one thing: an **effort multiplier** (0.95–1.10) applied to the step target. Walking 8,000 steps at 95kg is more physical work than at 60kg, and ignoring that quietly penalises heavier users — often the ones the app most wants to keep.

Note the direction carefully. A higher BMI **lowers** the step target (same effort, fewer steps required). It never raises anyone's target, and it never tells anyone to lose weight.

**The app never displays BMI, a weight category, or any judgment derived from either.** This is a hard rule, not a preference. [Systematic reviews](https://www.sciencedirect.com/science/article/pii/S174014452400158X) link diet and fitness tracking apps to disordered eating, body-image concerns and compulsive exercise; [qualitative work](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC8485346/) found users describing gamified tracking as driving "unhealthy competition with themselves to eat less and less." Our gamification is the exact mechanism implicated. The multiplier range is deliberately narrow — wide enough to be fair, too small to make body size a strategy.

**Indian BMI thresholds, not international ones.** ICMR-NIN and the Indian physicians' consensus put overweight at 23.0 and obesity at 25.0, versus 25/30 internationally, because South Asians carry more visceral fat and develop diabetes and cardiovascular disease at lower BMI. Using international cutoffs in a Bengaluru-first app would misclassify a large share of users.

**For under-18s, adult BMI does not apply at all** — [CDC guidance](https://www.cdc.gov/growth-chart-training/hcp/using-bmi/plotting-interpreting-bmi.html) requires age- and sex-specific BMI-for-age percentiles, since children's body composition changes with growth. If youth mode ever ships, this needs percentile curves, not the adult thresholds.

## Why signup is 18+ despite the 10–17 band existing

The 10–17 band is fully modelled in `ageTargets.ts` but `MIN_SIGNUP_AGE = 18` blocks registration.

**India's DPDP Act 2023 treats everyone under 18 as a child.** It requires verifiable parental consent before processing their data, and separately **prohibits tracking, behavioural monitoring, and profiling of children**. A gamified competitive leaderboard that tracks a 12-year-old's steps, meals and sleep, and ranks them against their neighbours, is close to a description of what the Act forbids — not a grey area.

Layer on the eating-disorder research above, which is strongest precisely in adolescents, and the under-18 tier is the highest-risk part of the whole product for what would be a small slice of the pilot audience.

**What shipping youth mode would require** (all of it, not some):
- A real verifiable parental consent flow, not a checkbox
- Minors excluded from public leaderboards, rankings and prize boards — the profiling parts
- BMI-for-age percentiles rather than adult thresholds
- Legal review specific to DPDP children's provisions

Changing `MIN_SIGNUP_AGE` alone is **not** sufficient and would be a compliance problem, not a feature flag. The constant is commented to say so.

## Badge ladder design

**Front-loaded on purpose, and the counts prove it.** 95 badges, distributed so the widest tier is the one you can clear on your first day:

| Rarity | Count |
|---|---|
| 🌱 Rookie | 28 |
| ⚡ Regular | 23 |
| 🔮 Rare | 20 |
| 🔥 Epic | 15 |
| 👑 Mythic | 9 |

About 17 of the 28 Rookie badges fall out of simply setting the app up and using it once — connecting a watch, picking a nickname, seeing your target, first session, first meal, first night of sleep, joining a clan. A ladder whose first rung is "walk 100 km" loses everyone in week one. Early wins are what convert a curious installer into a returning user, and they cost nothing.

This needed fixing once already: the distribution used to be 15/23/21/15/9, so REGULAR was *wider* than ROOKIE and a new user's first screen was mostly locked boxes. The count has to fall as difficulty climbs, or the shape is telling the opposite story to the intent.

Difficulty then ramps hard: ROOKIE (98% of users hold it) → REGULAR → RARE → EPIC → MYTHIC (0.1%).

**Rarity is shown as a percentage of users holding each badge.** "3% of people have this" makes rarity concrete in a way a colour tier doesn't, and it's the number people screenshot.

**The top tiers gate on consistency, not volume** — Unbroken (30-day streak), Full House (all three pillars, 7 days), Ghost Runner (365 days). Deliberate: a volume-gated endgame just crowns whoever has the most free time, which is the retention failure this whole design exists to avoid.

**Every badge says how to earn it.** Each carries `howTo` — concrete numbered steps — on its own detail screen, plus an optional tip surfacing a mechanic people otherwise miss ("it has to be taken in-app; camera-roll photos don't count — that's the anti-cheat"). A badge you can see but can't work out how to earn is a locked box, and locked boxes demotivate rather than motivate. Progress bars sit on every badge on one consistent scale, so the grid reads as a single system rather than a mix of states.

**Tone matters more than it looks.** Names like Monsoon Menace, Ghost Runner, and Body Clock are meant to be shareable. Generic names ("Level 3 Walker") get screenshotted by nobody, and the badge case is the app's cheapest growth surface.

## Events — the verification breakthrough

Geofenced check-in is the strongest anti-cheat mechanism in the product, and it arrived as a side effect of a social feature rather than a security one.

**Why it's stronger than everything else:** every other check verifies one person's data against itself (steps vs GPS, steps vs heart rate). A check-in verifies *multiple independently attested devices against each other*. Faking it means physically colluding devices in the same place at the same time — which is essentially just... attending the event. The cheat and the desired behaviour converge.

**It also solves the meal problem.** Photo verification of meals was always weak (you can photograph a meal you didn't eat). Fifteen people checked in at the same restaurant during the same two-hour window is real evidence something happened.

**Design cautions:**

- **Radius tuning matters.** 150m default, but urban GPS drifts badly between tall buildings. Too tight and honest attendees get rejected; too loose and someone checks in from the car park across the road. Log the distance distribution during the pilot before tightening.
- **Don't require check-in for the event to "count" socially.** Someone whose phone died still went for the run. Bonus points, not gatekeeping.
- **Events create a physical-safety surface.** Public events broadcast a location and time where people will gather. Keep event visibility to clan members, and don't expose attendee lists publicly.
- **Meal events with a partner restaurant is a business model**, not just a feature — restaurants pay for 20 confirmed diners on a Tuesday. Worth exploring alongside corporate wellness.

## Maps: deep link, don't embed

Deep-linking to the native maps app costs nothing, needs no API key, no billing account, and no development build — and gives users live traffic, transit, and their saved places, which an embedded map won't.

An embedded map (`react-native-maps`) means a Google Maps Platform billing account, per-load charges, and a prebuild. Worth it eventually for *showing a route on a session summary*; not worth it for "where is this venue".

## Rewards: choice as the mechanic

Offering three options per place is a better design than a bigger single prize, for reasons that aren't obvious:

1. **Autonomy makes a reward feel larger.** Choosing a ₹8,000 prize beats being handed a ₹10,000 one.
2. **It fixes fulfilment.** "We sent shoes, they wanted a voucher" is the single most common physical-prize failure. Let them pick.
3. **Showing prizes before winning is the actual lure.** A visible, specific prize with a visible choice motivates far better than "exciting rewards await".

**Clan rewards matter more than they look.** A group prize — dinner for the clan, race entries, kit — converts an individual competition into a collective one, and it's the thing most likely to make a clan recruit new members. It also gives the mid-pack member a genuine stake: they can't win the individual prize, but their contribution moves the clan.

**Keep the fulfilment burden in view.** Physical prizes every month across multiple zones means sourcing, storage, shipping, sizes, wrong addresses, and returns — an operational job, not a feature. At pilot scale this is manageable by hand; at three cities it isn't. Vouchers scale far better than physical goods, which is partly why one voucher option sits in every tier.

## WhatsApp instead of a feed — the right call, with one constraint to design around

**Cutting the in-app feed is a good decision.** It removes the UGC moderation burden (filtering, reporting, blocking, 24-hour report SLA, higher age rating, a human on rota every day), removes stranger-interaction risk, and stops competing with WhatsApp — where these communities already talk and always will.

**The constraint:** WhatsApp cannot be read programmatically. Verified as of Aug 2026 — the Cloud API's Groups API caps groups at **8 participants**, requires an **Official Business Account**, and only works in groups the business created. User groups are end-to-end encrypted; unofficial libraries (Baileys, whatsapp-web.js) breach the terms and get numbers banned. There is no compliant path to ingesting a 100-person community group.

**So: share out, don't read in.** The OS share sheet costs nothing, needs no API approval, and works with any group size.

**The verification problem solves itself once inverted.** Don't try to verify the post — verify the activity. Cards are generated only from already-verified session data, so a shared card is authentic by construction. Then:

- **Never award points for posting.** It's unverifiable, and paying for it produces spam in your users' WhatsApp groups — actively damaging, since the group is someone else's space.
- **Do award points for referrals that convert** (25 pts). A deep-link install is measurable, and it rewards the outcome rather than the gesture.

This also makes the growth loop honest: users share because the artefact is worth sharing, not because points are attached.

**Watch for:** share prompts becoming nagging. One tasteful share button per meaningful moment (streak milestone, clan record, personal best). Never a prompt after every session.

## The multiplier: one number, streak-weighted

Applied to the monthly Health Points total, shown once, resets on the 1st with the points.

```
multiplier = 1 + activeBonus + streakBonus          (capped 2.0x)

activeBonus = 0.30 · min(1, activeDays / 24)        ← milder
streakBonus = 0.70 · min(1, streakDays / 21)        ← stronger
```

**Streak outweighs active days better than 2:1** — 1.7x achievable from streak alone versus 1.3x from active days alone. They reward genuinely different things. Twenty active days can be twenty scattered days: a burst, a gap, another burst. Twenty *consecutive* days is a habit, and habit is the only thing that produces a health outcome. Paying more for the harder, more meaningful pattern is the whole point.

Active days still count, because otherwise a broken streak takes the entire multiplier with it — and someone who moved 24 days out of 30 has plainly had a good month whatever the calendar says.

**Thresholds are 24 and 21 days, not 30.** Full marks must be reachable without a perfect month. Requiring 30/30 makes one missed day feel like the month is already lost, which is exactly when people stop opening the app.

**The multiplier resets monthly with the points.** Carrying it over would compound month on month and hand early users a permanent edge — the thing the monthly reset exists to prevent.

## Clan streaks at 60%, not 100%

The threshold is the whole design. At 100%, a clan streak becomes a mechanism for blaming whoever broke it — one person's rest day, illness, or travel destroys shared progress, and social pressure lands on the least active member, who is usually the person the app most needs to keep.

At 60%, the group carries individuals. A member who takes a rest day is covered by others; the streak is a collective achievement rather than a hostage. Same reasoning as freeze days at the individual level.

**Don't add per-member visibility of who did and didn't hit goal each day.** Aggregate percentage only. The moment a clan can see exactly who let the streak slip, it becomes a shaming tool.

## Custom clans — probably the most important feature

> Written when this concept was called a "clan" and capped at 100. Clans were
> later deleted and the clan absorbed the role at a 50-member cap — see
> "Communities vs Clans" below. The reasoning here is unchanged and is why the
> clan exists at all.

Capped at 50 members, user-created. Three things this does that city leaderboards can't:

**1. It solves cold start.** A zone leaderboard with eleven people isn't a competition, and that's what every new city looks like on day one. A clan brings its own density — a running club, an office floor, an apartment tower arrives with 30–80 people already known to each other. **Launching clans-first and geography-second means the app is never empty.** In Bengaluru specifically, gated apartment complexes and RWAs are a ready-made unit of exactly this size, with an existing WhatsApp group to seed from.

**2. Accountability scales inversely with group size.** Being #400 in South Bengaluru is anonymous; being last among 22 colleagues is not. Small groups are where behaviour change actually happens, and it's why corporate step challenges work while public fitness leaderboards mostly don't.

**3. It's the growth loop.** Clans are invite-driven, so users recruit users. Geography can't do that — nobody invites a stranger to a pincode board.

**Recommendation: make clans the primary surface and zones the backdrop**, rather than the reverse. Zones give prizes and civic identity; clans give retention.

**Cap enforced in the database, not the UI.** A client-side check isn't a limit. There's a trigger.

**Moderation consequence:** private groups are moderation blind spots. Clans need admin roles (built into the schema) so reports get handled locally, and platform-level reporting must still work inside them — a closed group is where harassment is least visible.

## "Most active" — yes. "Healthiest" — no.

Worth being careful with the framing. The metrics measure **activity and consistency**. They do not measure health.

- A 62-year-old walking 4,000 steps daily after a knee replacement may be doing more relative work than a 25-year-old marathoner.
- Someone with a chronic condition, a disability, or a pregnancy is scored on a scale calibrated to neither their baseline nor their constraints.
- Calling the top of a leaderboard "healthiest" is a **medical claim the data cannot support**, and in a prize context it invites regulatory attention alongside being wrong.

**Use "most consistent", "most improved", "showed up most".** The community standings view deliberately ranks on *number of good days* rather than volume — same reasoning as the improvement board: ranking on volume just re-crowns whoever has the most free time.

**Accessibility improvement worth considering:** make **active minutes** an equal-status alternative to steps. Steps exclude wheelchair users, swimmers, cyclists, and many older users outright. Active minutes is also what the WHO guideline is written in (150 min/week moderate activity), so it's both more inclusive and better grounded. This is a small change now and a large retrofit later.

## Weighting: 70 / 20 / 10

**Move 70%, Sleep 20%, Eat 10%.** Reasonable split — workouts are the hardest to fake and the highest effort, so they should carry the score. Meals at 10% keeps a photo from ever being worth gaming, which is exactly what the meal-verification analysis wants.

**The 20% on sleep raises the stakes on how sleep is scored.** At 20% weight, sleep now materially affects prize standing — which is precisely the situation where scoring sleep *duration* would cause harm. Someone with insomnia, a newborn, or a night shift would lose real prize position for something they cannot control, and the orthosomnia risk (tracking anxiety making sleep worse) scales with how much the score matters.

Scoring **bedtime consistency** instead keeps the weight defensible: consistency is a behaviour, it's coachable, and a bad night's sleep after a normal bedtime costs nothing. **This distinction is load-bearing at 20% in a way it wasn't at 5%.** If anyone later switches sleep scoring to hours, the weight must come down at the same time.

Watch during the pilot: whether users with poor sleep hygiene feel the sleep component is unwinnable, and whether 70% on move makes the other two pillars feel decorative.

## Live streaming — build it late, fence it hard

**The safety issue is the main one.** A live workout stream broadcasts a person's real-time physical location. For someone exercising alone — and disproportionately for women — that's a stalking risk, not a privacy preference. Non-negotiables: community scope only (never public or area-wide), no precise location during or after, opt-in per session.

**Live video is the hardest moderation problem in the product.** Nothing can be pre-screened; harm happens while it's happening. Platforms with far more resources struggle with it. Realistically this needs live moderation capacity, a kill-switch, brief retention of recordings for review, and a defined incident process — none of which exists at pilot scale.

**It's also expensive.** Streaming infrastructure and per-minute delivery costs are real, recurring, and scale with engagement rather than revenue. A free app with popular live streaming loses money faster the better it does.

**Recommendation: Phase 3 at the earliest**, after the prize model is proven and there's moderation capacity. The +15% bonus is specced and the UI shell exists, so it can be switched on when the operational side is ready — but shipping it in the pilot would mean running a live-video platform before running a working leaderboard.

**Smaller design note:** a live bonus rewards people who are comfortable being watched, which correlates with confidence and fitness level rather than effort. That works against the improvement-over-volume principle the rest of the design leans on. Keeping it at 15% and community-only limits the distortion; making it larger would not.

## "Community", not "friends"

Renamed deliberately. In a pincode/zone-based app, most people you encounter are neighbours you've never met. "Friend request" from a stranger two streets away is socially odd and lowers accept rates; "community" frames it as belonging to a place rather than a personal relationship. It also sets a better norm for the feed — a neighbourhood noticeboard rather than an intimate clan.

## Social features — what they cost

Friends, co-workouts, and a feed are the highest-leverage retention features discussed so far. They're also, together, close to a second product. Worth naming the costs plainly before committing.

**The feed converts StepRank into a UGC platform.** That's a category change, not a feature. It brings mandatory moderation infrastructure (filtering, reporting, blocking, EULA, 24-hour response on reports — App Store Guideline 1.2), a higher age rating, and an ongoing human operational load that doesn't exist today. Someone has to actually action reports within 24 hours, every day, including the day of launch. Apps get rejected for missing this, and it's not a thing you can fake with a placeholder.

**Suggestion: ship friends + co-workouts first, feed later.** Friends and co-workout bonuses deliver most of the social retention benefit at a fraction of the risk — no public content, no moderation queue, no stranger interactions. The feed can follow once there's a reason to believe people want it. The UI is built either way; the decision is what to switch on.

**Co-workout is a points exploit unless proximity is verified.** Two friends tapping start simultaneously from different cities is trivial, and a 20% bonus on every session is worth real effort to farm. Requiring ≥10 minutes of time overlap *and* ≤150m GPS separation makes the co-workout claim exactly as hard to fake as the underlying sessions. Cap at 3 buddies so a group of twenty can't compound it.

Open question: what happens when one person's GPS drops mid-session? Suggested default — grant the bonus if proximity held for the required overlap before signal loss, rather than voiding it. Don't punish a tunnel.

**Route privacy is a safety issue, not a preference.** Shared route data reveals home addresses; Strava's heatmap notoriously exposed military base layouts, and the same mechanism exposes ordinary users' homes. Obscure start and end points by default, never show precise routes to non-friends, and keep area suggestions at zone/pincode granularity. Getting this wrong once is the kind of story that ends a fitness app.

**Feed tone is a health guardrail.** Fitness feeds drift toward body comparison, before/after photos, and appearance ranking — a known contributor to disordered eating and exercise. Keep posts anchored to effort and consistency: distance, duration, streaks, badges. No weight, no body metrics, no physique photos. This is cheap to enforce now and near-impossible to walk back once the norm is set.

**Also worth watching:** friends-only leaderboards can demotivate the least-fit person in a friend group, who is often the person who most needs the app. The improvement board and age-band split already partly address this — make sure the friends surface leans on those rather than raw step totals.

## Meal photos — verifying the right thing

**AI-generated images are the least likely attack.** Ranked by what people will actually do:

1. Google "healthy meal", save, upload — trivial
2. Photograph the same salad every day — trivial
3. Photograph a friend's meal, or one they didn't eat — trivial
4. Screenshot someone's Instagram — trivial
5. Generate one with AI — more effort than 1–4, for the same result

Building AI-watermark detection first would be defending the back door while the front door is open. **In-app-capture-only defeats attacks 1, 4, and 5 outright**, and perceptual hashing handles 2. Nothing catches 3 — accept that.

**Why C2PA can't be the answer.** Content Credentials are cryptographically sound but fragile in transit: research finds manifests stripped or invalidated across the majority of common distribution channels, and WhatsApp, iMessage, and Facebook all re-encode on upload and remove them silently. A screenshot, or a photo of a screen, produces a clean file with no link to the original. So: *credentials saying "AI-generated" is strong evidence to reject; no credentials is no evidence at all.* Encode that asymmetry — never treat missing credentials as suspicious.

**Why general AI detectors are worse than useless here.** 94–97% accurate in lab conditions, below 50% on real-world screenshots and compressed uploads. Consumer detectors run 5–15% false-positive rates on genuine photographs. At any real user count, that means routinely accusing honest people of cheating over a 5-point bonus. The trust damage exceeds the cheating prevented. SynthID is more robust but only covers Google's own models and only Google can check it — and its detector had documented reliability problems as recently as mid-2026.

**The real defense is economic.** 5 points, twice a day, against sessions worth 145–210. Make cheating not worth the effort and most of the verification problem evaporates. If meal points ever grow into something worth gaming, this whole analysis needs redoing.

**Health and safety — treat as a hard constraint.** Rewarding food photography sits close to territory that can reinforce disordered eating: scoring meals, judging "good" versus "bad" food, calorie counting, or streaks that punish a missed log. The design deliberately avoids all of it — points are additive only, there is no penalty path, no classification of food quality, and meals never touch streaks. If anyone later proposes "bonus for low-calorie meals" or "streak for logging every meal," that's the line. Don't cross it.

**Privacy.** Meal photos are taken in homes and restaurants and will contain faces, addresses, and children in the background. Needs a retention policy, a delete path, and compliance with India's DPDP Act before launch. Do not train anything on these images.

## Sync timing — why the midnight job lives on the server

**The intent:** read health data once a day rather than continuously, so the app isn't constantly asking for vitals. Correct instinct — but the "once a day at 12:00 am" part can't be implemented on the phone.

**What iOS actually allows.** HealthKit background delivery (`HKObserverQuery` + `enableBackgroundDelivery`) supports `.immediate`, `.hourly`, `.daily`, and `.weekly` frequencies — so a daily cadence is real. What it does *not* offer is a chosen wall-clock time: iOS wakes the app when new data arrives, throttles step data into batches, and requires the completion handler to be called within a short window or it revokes background delivery for that type. `BGAppRefreshTask` is similarly discretionary — you request, iOS decides. Android is more permissive (periodic `WorkManager`, 15-minute floor) but still subject to Doze.

**So the close moves server-side.** The phone uploads opportunistically — on foreground, and on its daily background wake. The backend closes the day at 00:00 IST from whatever it holds. This is the only clock that actually fires on time, and it doesn't depend on any phone being awake.

**Grace window is not optional.** Phones are off, in airplane mode, or out of signal at midnight constantly. Closing hard at 00:00 would hand zeroes to honest users. Accept late data until 03:00 IST, then lock permanently — the lock matters because a leaderboard that can be retroactively rewritten isn't a leaderboard.

**Read on foreground too.** Reading when the app opens is free, unthrottled, and needs no background permission. Relying only on a daily background sync would leave the Today screen showing yesterday's numbers all day, which reads as broken. Foreground read for freshness, daily background wake for streak and notification continuity.

**Android platform risk worth tracking:** Google Fit APIs are closed to new signups (since May 2024) and supported only through end of 2026. Health Connect is the only path forward, and there's no automatic migration of users' historical Google Fit data — they reconnect each source themselves. Assume some onboarding friction for Android users switching over.

## Activity bonuses and why they're capped

Thirteen activity types earn bonus Health Points on top of the movement itself: park walks, yoga, Zumba, strength, swim, group rides, and the race ladder from 5K to Ironman.

Every one has a **monthly cap**, and the cap does two jobs that happen to want the same thing:

1. **Anti-exploit.** Uncapped, a big endurance bonus becomes the whole game — log four marathons, ignore everything else, win the month.
2. **Anti-overexertion.** Four marathons in a month is genuinely bad for a person. Endurance races need weeks of recovery; the cardiac and overuse risks of stacking them are real.

So for the long events **the cap IS the health advice**, not a grudging limit. The shape the numbers encode: daily movement is generous and effectively uncapped; the longer and harder the event, the scarcer the bonus.

| | Bonus | Cap/month | Ceiling |
|---|---|---|---|
| Park walk 🌳 | 15 | 12 | 180 |
| Yoga 🧘 / Zumba 💃 | 20 | 12 | 240 each |
| Strength 🏋️ / Swim 🏊 | 25 | 10 | 250 each |
| Group ride 🚴 | 25 | 8 | 200 |
| 5K → 15K 🏃 | 40–80 | 4→2 | ~160–180 |
| Half marathon 🎽 | 120 | 2 | 240 |
| Marathon 🏅 | 200 | 1 | 200 |
| Triathlon 🏆 | 250 | 1 | 250 |
| Ironman ⚡ | 400 | 1 | 400 |

Note twelve park walks (180 HP) sit near a marathon's ceiling (200 HP), and beat it comfortably per unit of injury risk. Deliberate: showing up beats heroics, the same message as the multiplier.

**Endurance caps tighten with age** (×0.75 at 45–59, ×0.5 at 60+), for the same recovery reasons as the deviation penalty. Applied only to *how often*, never to the points earned — a 60-year-old finishing a marathon earns exactly what a 25-year-old does.

**An overall ceiling of 600 HP/month** sits on top of all of it. The per-activity caps were set independently and together left a theoretical ~3,000 HP ceiling — roughly a whole month of perfect base scoring. No real person does sixty sessions a month, but "no real person would" is not a guardrail. 600 is about 20% of a perfect month: enough that events feel worth doing, not enough that event-stacking beats simply showing up daily.

**Capped out still counts.** The steps, distance and active minutes score normally through the usual Heart Points path; only the extra bonus stops. Telling someone their run "didn't count" would be false, and it's the kind of thing that makes people stop logging honestly.

**Everything is watch-verified.** Each activity declares required signals — GPS distance, heart rate, duration, cadence, elevation, or an event check-in. Missing any means unverified, and unverified means no bonus. Nothing here is self-reported.

## Communities vs Circles — resolved by deleting circles

> **OUTCOME: circles are gone. The clan is the only group.** The reasoning below is
> kept because it explains what was tried and why the final answer is what it is.
> Skip to "Why circles were cut" for the conclusion.

**This was the muddle.** "Community" and "circle" were the same concept under two names: circles were competitive *and* you could join several. The mock data even had one user in three circles at once while the rules file insisted on one. Any leaderboard built on that measures membership overlap, not habits.

The first fix attempted was not to pick one, but to make them genuinely different:

| | 🏘️ **Community** | ⭕ **Circle** |
|---|---|---|
| How many | Exactly **one** | **Many** (soft cap 5) |
| What it is | Your team | Your groups |
| Based on | Where you live | What you do |
| Competes? | **Yes** — ranked | **Never** ranked |
| Your points | Land here | Never land here |
| Size | Up to 100 | Any |
| Leaving | 14-day cooldown | Instant, any time |
| Example | "Prestige Lakeside Walkers" | "Tuesday Yoga", "5am Cubbon Runners" |

**Why one community.** It competes, so it must be singular. Your Health Points land in exactly one community's total, ever — that's what makes the community board mean something. Every group's number is the honest sum of people who actually chose it, and no strong walker can inflate five groups at once. The 14-day cooldown stops people hopping into whichever community is about to win the month.

**Why many circles is safe.** A circle carries **no score**. Nothing is summed, nothing ranked, so joining ten circles gives exactly zero competitive advantage — it just means more invitations. That's the whole trick: **plurality is safe precisely because circles have no total.**

**The load-bearing consequence:** the moment anyone proposes a circle leaderboard, the farming problem returns and circles have to become singular again. If circles ever need to compete, they've become communities and should be renamed.

**Naming keeps them apart.** Communities are place-named, circles are activity-named. If a circle is called "Prestige Lakeside Walkers" nobody will ever learn the difference.

**Alliances stay at community level only.** Two communities co-hosting a neighbourhood park walk is a real need. For circles it isn't — "let me attend their event" is already solved by joining the circle, so an alliance system there would be machinery around a problem that doesn't exist. Alliances share the *event* only: each person still earns their own points into their own community.

### Why circles were cut

The table above is coherent on paper and still failed in the product. Three reasons:

1. **The distinction never survived contact with a user.** Explaining "you have one community which is ranked, and many circles which are never ranked, and your points go to the first but not the second" takes a paragraph. Anything needing a paragraph of explanation before the first tap is a feature that will be misunderstood in the wild, and the whole design above exists only to keep two similar things apart. Deleting one removes the need to explain either.
2. **Circles were carrying almost no weight.** Strip out ranking and points and what remains is events plus a shared streak — both of which the single group does perfectly well.
3. **It halved the surface area.** One group means one word, one membership, one join flow, one roster, one streak rule.

**What replaced the alliance handshake.** Alliances existed so two communities could co-host. That is now a single field on the event, `openTo: 'community' | 'nearby'` — the organiser chooses, and anyone nearby can check in. Same outcome, no negotiation, no pending state, no extra screen.

**The clan settled at 50 members, not 100.** With circles gone the clan absorbed the social role, and 50 is small enough that a member can plausibly know the roster. Clan Points are now the **cumulative** sum rather than an average, because the 50-cap bounds the size advantage and a cumulative total gives clans a reason to recruit. Average HP per member is shown alongside so a small sharp clan can still see it outperforms per person, and the per-member figure divides by the **peak** roster that month so purging low scorers gains nothing.

**The load-bearing warning below still applies**, transposed: if a second, plural, *ranked* group concept is ever proposed, the farming problem returns exactly as described.

## Subscription: provisioned, off, and never pay-to-win

Built now so switching it on later is config rather than refactor. `FREE_FOR_EVERYONE = true` today; every entitlement check returns true.

**Free for everyone under 1,000 members.** That's a promise to early users, not a guess — they carry the risk of an unproven app and shouldn't also carry a bill.

**StepRank Plus, ₹499/year** (~₹42/month) once monetisation activates. Deliberately small: this competes with free defaults, and the goal is covering costs at scale, not extraction.

**The rule that cannot be broken: money never buys competitive advantage.** No point multipliers, no prize eligibility, no leaderboard boost, no tier acceleration, no extra communities.

Two reasons, the second being the serious one:

1. **It would wreck the product.** Age-scaled targets, the plateau, the improvement board, per-member clan averages — all of it exists to make the leaderboard a fair read on effort. Selling rank makes all of it decorative.
2. **It is a legal problem.** StepRank awards real prizes. A paid entry that improves your chance of winning starts to resemble paying to enter a competition of chance — the exact territory Indian gambling regulation covers and Karnataka enforces aggressively. Cash prizes are already blocked pending legal review; pay-to-win would drag the non-cash prizes into the same question.

So Plus sells depth and convenience — full history, deeper trends, data export, badge showcase, early event sign-up, and a **member kit** (steel bottle, tee, reflective band) — and never sells standing. If a future feature idea can't be placed in that list without touching rank, it doesn't ship as a paid feature.

### Merch included vs. merch awarded — the distinction that matters

The member kit is **included with every subscription**. Everybody who subscribes gets one. That is an ordinary product bundle — legally, a magazine sending you a tote bag.

The version that was considered and rejected: awarding the bottle to the **top 50 subscribers by Health Points**. That is paying money for a better chance at a prize, which is a prize competition with a paid entry — the Prize Competitions Act and state lottery territory already blocking cash prizes here, and Karnataka enforces it aggressively.

The difference is entirely whether the goods are *ranked* or *included*. If a future idea sounds like "subscribers compete for X", it belongs in a legal review, not in a feature spec.

**Founding-member scarcity is by join order, not performance** — first 500 subscribers, no competition, no amount of Health Points affects it. Scarcity that creates urgency without creating a contest.

## Storage and Google Drive backup

**Why encrypt the profile locally, even though it's small.** Name, home area, and daily goal aren't sensitive the way health data is, but they were sitting in plain unencrypted JSON on disk (`AsyncStorage`), readable by anything with filesystem access to the app's sandbox — a rooted/jailbroken device, an unencrypted backup, a debugging tool. Moving it into the OS Keychain (iOS) / Keystore (Android) via `expo-secure-store` costs almost nothing and closes that off. Worth doing now, before there's real health data to protect, so the pattern is already in place when Phase 2 adds it.

**Why Google Drive and not our own backend.** The alternative — standing up a server to hold user data — brings real ongoing cost, a security surface to maintain, and a DPDP Act compliance burden, for a feature (personal backup/restore) that Google's infrastructure already solves well. Drive also has a property a custom backend wouldn't: the user can open the file themselves and see exactly what's stored — no black box, no trust-us. This isn't a Phase 2 backend arriving early; it's storage the user already owns, with the app as a thin client.

**Why `drive.file` scope, not full Drive access.** `drive.file` restricts the app to files it created itself — it can never see the rest of a user's Drive. Two effects: it's the honest ask (the app only needs its own backup file), and it keeps the OAuth consent screen out of Google's "restricted scope" verification process, which is a multi-week security review meant for apps requesting broad access. Not needed here.

**Why only the profile, for now.** It's the only thing Phase 1 actually persists — badges, streaks, and leaderboards are generated mock data, regenerated each run, with nothing real to back up yet. As Phase 2 adds real workout/meal/sleep history, extend the same backup file rather than inventing a second sync mechanism.

**Why this needs an EAS development build.** Google deprecated sign-in from apps without their own registered bundle ID/package name — Expo Go shares one bundle ID (`host.exp.exponent`) across every app running inside it, so Google can no longer let it complete an OAuth flow on an app's behalf. This forces the one-time move from Expo Go to a custom development build earlier than `app-roadmap.md` originally planned (that build step was slated for right before store submission) — but it's the same build pipeline either way, not wasted work.

## Geography rollout

**Zones first (North/East/South/West Bengaluru), pincodes later.** A pincode-level board only works once a pincode has enough active users to feel like a competition — early on, most would have single-digit participation, and "rank 2 of 3" is not an achievement. Zones give a credible field from day one.

Pincode is still captured at onboarding from the start, so per-pincode boards can be enabled later without re-onboarding anyone. Open question: what triggers the switch — a fixed user count per pincode, or a manual flip per area?

## Gamification

### The core problem this solves

With a pure "most steps wins, top 3 get prizes" model, the same few ultra-active users with the most free time win every cycle. Everyone else does the math within two weeks, concludes they can't place, and churns. **Retention is a bigger risk than cheating.** Most of the below exists to fix that.

### Make more people able to win

- **Leagues / divisions** (Duolingo model) — tiers of ~30 users; top few promote, bottom few demote. *Considered and rejected:* the promotion/demotion machinery became a fourth competing answer to "how am I doing?" alongside tier, rank and percentile. Splitting boards by **age band as well as area** achieves the same "always in a winnable race" goal without another ladder to explain.
- **Score on improvement, not volume** — a parallel board ranking "% above your own 30-day average" lets a 4k/day user beat a 20k/day user. Rewards the behavior change that actually matters.
- **Percentile framing** — "top 12% in Koramangala" reads as achievement; "rank 847" reads as failure.

### Reward consistency over heroics

- **Streaks** — consecutive days hitting goal. Most addictive mechanic in fitness apps, and it rewards habit over one punishing Sunday.
- **Streak insurance** — 1–2 earnable freeze days per month. Without it, one missed day destroys a 60-day streak and the user quits outright. Duolingo learned this the hard way.
- **Consistency multiplier** — 7 days at 8k should beat one day at 40k plus six at zero.

### Badges

Tiered, so there's always a next rung (the 95-badge Rookie→Mythic ladder; distance badges at 100/500/1000 km lifetime). Plus a handful of odd, shareable ones: early riser (steps before 7am), weekend warrior, monsoon walker (walked on a heavy-rain day), explorer (steps in 5+ pincodes). The strange ones get screenshotted and shared; the numeric ones drive grinding.

### Bonus points

- Double-point windows during low-activity hours, nudging morning/evening walks
- Themed challenge weeks ("10k a day for 7 days") — completion-based, open to all, not rank-based
- Milestone jackpots — cross 1,000 km lifetime and get something regardless of rank

### Use the geography

Pincode ranking is a real differentiator — lean in. Neighborhood-vs-neighborhood team totals where individual contribution feeds a group. Team belonging retains people far better than solo competition, and it makes a mid-pack user's 6,000 steps feel like they mattered to someone.

### Seasons

Monthly or quarterly resets. Stops one dominant user permanently owning the board, keeps latecomers from joining an already-lost race, and gives prizes a natural rhythm.

---

## Guardrails to build in deliberately

**Overexertion.** Prize-driven step competitions demonstrably push some people into injury — a known pattern in step challenges, not hypothetical. Cap steps counting toward rankings per day (~25k), treat rest days as part of a healthy streak rather than breaking it, never frame rest as failure. Bonus: a daily cap also removes the payoff for spoofing huge numbers, so it doubles as anti-cheat.

**Reward psychology.** Fixed, predictable rewards get boring; occasional surprise drops to random active users sustain engagement better. But unpredictable reward schedules are the same mechanic slot machines use — keep it light and transparent, not engineered to hook.

---

## Ideas not yet committed

Ranked by likely impact per unit of effort.

**1. Corporate wellness as the business model.** Consumer prize apps in India monetise badly. Companies already buy employee wellness, already run step challenges, and a clan maps exactly onto a team or floor. B2B pricing per employee per month is real recurring revenue, funds the prizes, and sidesteps the gambling-adjacent regulatory question entirely. Apartment associations and gyms are the same shape of customer.

**2. Clan streaks.** A group streak — "our clan has hit its goal 12 days running" — is the strongest accountability mechanic available, because letting the group down is heavier than letting yourself down. Needs care: it must not become a way to blame the one person who broke it. Suggested shape: the streak needs *most* of the group, not all of it.

**3. Weekly clan digest.** A short recap — who improved most, group total, next challenge — is cheap to build, gives lapsed users a reason to return, and is a natural notification that isn't nagging.

**4. Rotating spotlight instead of a fixed MVP.** If the same person wins every week, everyone else stops reading. Rotate what's celebrated: most improved, longest streak, most consistent, first session of the week, most kudos given.

**5. Onboarding via invite link.** Someone who joins an empty app churns. Someone who joins *into a clan of 40 neighbours* is retained on day one. Make invite links the primary install path.

**6. Active minutes as a first-class metric alongside steps.** More inclusive (wheelchair users, swimmers, cyclists, older users), and matches the WHO's own guideline framing.

### Streaks, naps and derived badges — decided Aug 2026

**A rest day bridges a streak; two in a row end it.** The app has shipped the
line "Rest days never break a streak here. That is deliberate." for months with
nothing computing a streak at all, so whether a 7-day badge was reachable for
someone who takes weekends off was undefined. Taken literally the promise makes
every streak 365 days long, because a day you did nothing is indistinguishable
from a day you rested — and the badge ladder collapses. One day off is part of
training, a week off is a break. `streakDays()` in `scoring.ts`.

A streak also counts days that **reached the target**, not days that were merely
"active". The simulation used activity, which is why a Casual archetype that
never once hit its goal still reported a 7-day streak.

**Naps earn Mind points, flat.** 2 points each, two a day, inside Mind's
existing 20-point budget — the same shape as meals. Deliberately NOT
proportional to duration: this section already establishes that scoring sleep
duration punishes insomnia, shift work, a newborn and illness, and that the
orthosomnia risk scales with how much the score matters. A nap has no bedtime to
be consistent about, so it pays a flat amount for having happened. Sleeping
longer never earns more; it also never costs anything.

**Badge progress is derived, not authored.** Every badge carries a `metric`
naming the quantity its target measures, and progress is computed from a
`YearStats` snapshot. The literals it replaced had drifted badly — a 61 km badge
beside a 3,134 km lifetime, a 30-day-streak badge showing unearned against a
longest streak of 34, and a Mythic badge still targeting the pre-simulation
24,000 HP threshold against a real 90,000. Two metrics stay un-derivable and are
named as such: `community` (depends on other people) and `manual` (measures
something the app does not track, like a water goal).

**A casual year is now a test, not a claim.** `scripts/simulate.ts` evaluates
every badge against the year each archetype actually produces, and asserts a
casual user clears nearly all rookie, most regular, most rare, a few epic and no
mythic while landing in Rare. The archetype used to *declare* its badge count
and the simulation believed it.

**7. Rest-day intelligence.** ✅ **Built** — `src/data/coach.ts`. The app no longer just treats rest as neutral; it recommends one. A streak of 10+ days with 6 of the last 7 active produces a `rest` nudge, and that nudge outranks every other suggestion the coach can make, including "you're 5 points off a full day". That priority ordering *is* the feature — a coach that says "nearly there" to someone on day fourteen is the thing this note was written against.

Everything else about it follows from the constraints already in this document: one nudge at a time (never a list), `null` as the common output (silence over nagging, the `CHEER_DAILY_LIMIT` reasoning applied to the app's own voice), no grading of a short night or a missed day, nothing about bodies or food quality, and no health claims. It is in-app only — push notifications remain out of Phase 1 scope. The simulation asserts the rest-priority and the before-6am silence, because both regress invisibly: a coach that quietly stops recommending rest just looks like a coach with less to say.

**8. City expansion sequencing.** Don't launch a new city on geography. Launch it by recruiting 5–10 clans first (a running club, two apartment complexes, an office), then switch on zone boards once there's density. Clan-first expansion is repeatable; leaderboard-first isn't.

## Open questions

- How is a "pincode" assigned and verified — self-declared at signup, or GPS-derived? Affects both fairness and spoofing.
- What happens to rankings when someone moves or travels?
- Minimum participants for a pincode leaderboard to be meaningful? (Rank 1 of 2 isn't an achievement.)
- Prize fulfillment logistics at scale — who ships, what budget, how often?
- Do users without a smartwatch get to participate at all (phone-only tier), or is a watch required?
