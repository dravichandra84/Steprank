# Setting up Google Drive backup

The code for "back up my profile to Google Drive and restore it on another
phone" is already in the app (Settings → Backup & sync). It won't work yet —
it needs two things only you can do, because they involve your own Google
account and a one-time app build:

1. A free Google Cloud project, so Google will let StepRank ask for
   permission to save a file to a user's Drive.
2. A **development build** of the app, because Google no longer allows
   sign-in from inside Expo Go (the app you've been testing with). This is
   the same kind of build the app will eventually need to submit to the App
   Store and Play Store — you're not doing extra work, just doing it a bit
   earlier.

Budget about 30–40 minutes the first time. None of this costs money (Google
Cloud's OAuth setup is free; you'll eventually pay Apple's $99/year and
Google Play's $25 one-time when you actually publish, per `app-roadmap.md` —
not needed just to test this).

---

## 1. Create a Google Cloud project

1. Go to [console.cloud.google.com](https://console.cloud.google.com) and
   sign in with the Google account you want the app to use for testing.
2. Click the project dropdown at the top → **New Project**.
3. Name it something like "StepRank" → **Create**.
4. Make sure the new project is selected in the dropdown before continuing.

## 2. Enable the Drive API

1. In the left menu: **APIs & Services → Library**.
2. Search for **Google Drive API** → open it → **Enable**.

## 3. Configure the OAuth consent screen

1. **APIs & Services → OAuth consent screen**.
2. User type: **External** → Create.
3. Fill in the required fields (app name "StepRank", your email for support
   and developer contact). Everything else can stay default.
4. On the **Scopes** step, click **Add or Remove Scopes**, and add:
   `https://www.googleapis.com/auth/drive.file` (this is the narrow scope
   that only lets the app see files it created — not your whole Drive).
5. On the **Test users** step, add your own Gmail address (and anyone
   else's who will test the app). While the app is in "Testing" status,
   only listed test users can sign in — that's fine for now.
6. Save through to the summary page. You do not need to submit for
   verification — that's only required if you later move to
   "In production" with sensitive scopes at scale.

## 4. Create OAuth client IDs

You need **two** client IDs — one for iOS, one for Android. Both live under
**APIs & Services → Credentials → Create Credentials → OAuth client ID**.

**iOS client:**
- Application type: **iOS**
- Bundle ID: `com.steprank.app` (already set in `app.json`)
- Create → copy the **Client ID** shown (looks like
  `123456-abc.apps.googleusercontent.com`)

**Android client:**
- Application type: **Android**
- Package name: `com.steprank.app` (already set in `app.json`)
- SHA-1 certificate fingerprint: you'll get this from EAS in step 5 below
  (skip this field for now, you can add it after the fact — click the
  client afterward to edit it)
- Create → copy the **Client ID**

## 5. Paste the client IDs into the app

Open `src/lib/googleDrive.ts` and fill in the two constants near the top:

```ts
const GOOGLE_IOS_CLIENT_ID = 'paste-your-ios-client-id-here';
const GOOGLE_ANDROID_CLIENT_ID = 'paste-your-android-client-id-here';
```

Tell Claude Code once these are in — it can verify the file compiles.

## 6. Build a development build with EAS

From `steprank/`:

```bash
npm install -g eas-cli
eas login          # creates a free Expo account if you don't have one
eas build:configure
eas build --profile development --platform ios
eas build --profile development --platform android
```

This queues a cloud build for each platform (takes 10–20 minutes). When it
finishes, EAS gives you a link/QR code to install the build directly on
your phone — no App Store or Play Store needed for this.

**Get your Android SHA-1** (needed to finish step 4's Android client):

```bash
eas credentials
```

Choose Android → view your app signing credentials → copy the SHA-1
fingerprint → paste it into the Android OAuth client in Google Cloud
Console (Credentials → click the client → add the fingerprint → Save).

## 7. Run the app with the new build

Once the development build is installed on your phone, stop using Expo Go
for this project. Instead:

```bash
npx expo start --dev-client
```

Scan the QR code — it opens in your new development build (it looks and
behaves just like Expo Go, but it's your app's own container, which is
what lets Google Sign-In work).

## 8. Test it

Open the app → Profile → ⚙️ Settings → **Backup & sync** → **Connect
Google Drive**. Sign in with a test user you added in step 3. Approve the
permission screen (it'll say something like "StepRank wants to see and
download files it created" — that's the narrow `drive.file` scope working
as intended). It should then back up automatically and show "Last backed
up just now."

To prove multi-device sync works: connect the same Google account on a
second phone (or a simulator) and tap **Restore**.

---

## Troubleshooting

- **"Error 400: redirect_uri_mismatch"** — the `scheme` in `app.json`
  (`steprank`) has to match what you built. Rebuild the dev client if you
  changed it after building.
- **"Error 400: invalid_client"** — double check you pasted the right
  client ID for the right platform (iOS ID for iOS builds, Android ID for
  Android builds) into `googleDrive.ts`.
- **"Access blocked: StepRank has not completed Google verification"** —
  make sure the Google account you're signing in with is listed as a test
  user in step 3. Only listed test users can sign in while the app is in
  Testing status.
- **Stuck in Expo Go by habit** — Expo Go can't do this at all (it'll fail
  silently or error immediately on "Connect Google Drive"). You must use
  `npx expo start --dev-client` with the development build installed.
