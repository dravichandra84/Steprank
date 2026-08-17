# Building & Shipping an iOS + Android App with Claude

**Your setup:** Mac · simple utility/tracker app · goal is both app stores.

---

## The short version

You'll write **one** codebase in React Native using **Expo**, and Claude writes the code. Expo's cloud build service (EAS) turns that into an iPhone app and an Android app and submits them to both stores. You never open Xcode.

Realistic timeline for a first-timer: **working app on your phone in a weekend; live in both stores in 4–8 weeks.** The gap is almost entirely store bureaucracy, not code.

---

## Do this today (before writing any code)

**Register your Google Play developer account now — $25, one time.**

Google requires new personal accounts to run a closed test with **12 testers for 14 consecutive days** before you can publish publicly. The clock can't start until the account exists and you have something to test. This is the single biggest cause of "my app is done but I can't ship it."

Two ways to soften it:
- Line up 12 people with Gmail addresses early (friends, family, a Discord/Reddit group). They just need to install it and leave it installed.
- If you register as an **organization** with a real legal business entity, you're exempt from the rule entirely. Worth considering if you already have an LLC or equivalent.

**Apple:** $99/year, renews annually. You can register this later — Apple has no equivalent tester requirement. Enrollment approval can take a few days, so don't leave it to the last week.

---

## Step 1 — Set up your Mac (about an hour)

Install these, in order. Claude can walk you through each one and debug errors as they come up.

| Tool | What it's for |
|---|---|
| **Homebrew** | Package manager; makes everything else one command |
| **Node.js (LTS)** | Runs the build tooling |
| **Claude Code** | Claude in your terminal, working directly on your project files |
| **Expo Go** (from the App Store, on your phone) | Lets you see your app live on your actual phone |
| **Xcode** | Only needed later, for the iOS simulator. It's a large download — start it early |

You do **not** need Android Studio unless you want an Android emulator. Testing on a real phone is easier and more honest anyway.

---

## Step 2 — Write a spec before you write code

This is the step people skip, and it's the one that determines whether the project works.

Have a conversation with Claude and produce a short document covering:

- **What the app does in one sentence.** If it takes two, cut something.
- **Every screen**, listed. A tracker app is usually 3–5: list, add/edit, detail, settings.
- **What gets stored**, and where. For a simple tracker, on-device storage is enough — no server, no accounts, no monthly bill, no privacy headaches. Only add cloud sync if you truly need it, and add it later.
- **What's explicitly out of scope for v1.** Write this down. It's the list you'll point at when you're tempted to add "just one more thing."

Save it as `SPEC.md` in your project folder. Claude Code reads it on every session, so your app stays consistent instead of drifting.

---

## Step 3 — Build it

In your project folder, ask Claude Code to scaffold a new Expo app and then build features one screen at a time. Run it on your phone via Expo Go from day one — seeing it live changes what you ask for.

**How to work with Claude effectively here:**

- **One thing at a time.** "Add a screen that lists entries with date and amount" beats "build the whole app."
- **Describe the behavior, not the code.** "When I swipe left on a row, it should offer to delete, with a confirm" — Claude handles the rest.
- **Paste errors verbatim.** The full red text, not a summary. Nearly all of them are fixable in one round.
- **Commit to git after each working feature.** Ask Claude to set this up. It's your undo button when a change breaks something and you can't see why.
- **When you're stuck in a loop** — two or three failed fix attempts on the same bug — stop and ask Claude to explain what it thinks is happening before trying again. Loops usually mean a wrong assumption, not a hard problem.

**The honest caveat:** you'll be shipping code you can't fully read. That's fine for a personal tracker. It stops being fine the moment you handle other people's passwords, payments, or health data — at that point get a human to review it.

---

## Step 4 — Real builds and store accounts

When the app works on your phone, run `eas build` (Claude will set up the config). EAS builds both platforms in the cloud and generates the signing certificates and keystores for you — the part that historically caused the most pain.

**While builds run, prepare the store assets.** These are required and take longer than expected:

- **App icon** — 1024×1024, no transparency, no rounded corners
- **Screenshots** — from the simulator or your phone, for several device sizes
- **Privacy policy** — a hosted URL. Both stores require one even if you collect nothing. Claude can write it; you need somewhere to host it (a GitHub Pages site is free).
- **Description, keywords, category, content rating**
- **Data safety form** (Google) and **privacy nutrition labels** (Apple) — declare what you collect. For a local-only tracker, that's mostly "nothing," which makes this easy.

---

## Step 5 — Testing, then submit

- **Android:** push to closed testing, get your 12 testers opted in, wait out the 14 days. Start this as early as you have anything installable — it runs in parallel with everything else.
- **iOS:** push to TestFlight. Faster and less ceremonious; you can invite testers by email immediately.

Then `eas submit` sends the builds to both consoles.

**Review times:** Apple is usually 24–48 hours. Google is a few days for a new account. Expect at least one rejection — it's routine, not a verdict. Common causes: missing or broken privacy policy link, a login the reviewer can't get past, crashes on a device size you never tested, or metadata that promises more than the app does. Paste the rejection into Claude; most are a one-line fix and a resubmit.

---

## Things that will actually slow you down

Ranked by how often they bite people, not by how hard they are:

1. **The 12-tester rule.** Weeks of delay if you discover it at the end. Start it now.
2. **Scope creep.** Every feature you add before v1 ships is a feature you're debugging instead of launching.
3. **Store assets.** Screenshots and privacy policies feel trivial and consistently take a full day.
4. **Apple enrollment delays.** Identity verification can take several days.
5. **Not testing on a real device early.** The simulator lies about performance, gestures, and keyboard behavior.

---

## Total cost

| Item | Cost |
|---|---|
| Google Play developer account | $25, one time |
| Apple Developer Program | $99/year |
| Expo EAS | Free tier is enough to start; paid plans speed up build queues |
| Everything else | $0 |

**First year: ~$124.**

---

## Sources

- [EAS Build — Expo Documentation](https://docs.expo.dev/build/introduction/)
- [App testing requirements for new personal developer accounts — Play Console Help](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en)
- [Everything about the 12 testers requirement — Google Play Developer Community](https://support.google.com/googleplay/android-developer/community-guide/255621488/everything-about-the-12-testers-requirement?hl=en)
- [App Store Requirements: iOS & Android Submission Guide 2026](https://newly.app/articles/app-store-requirements)
