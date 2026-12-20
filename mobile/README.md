# Velora mobile app

The Android + iOS app, built with **Expo (SDK 58) + React Native + TypeScript**.

**Status:** sign-in, profiles, Discover, requests and matches run on the API in [`../api`](../api/README.md), which must be running. Board and chat messages are still on the device only.

## What works

| Area | What you can do | Pattern borrowed from |
|---|---|---|
| **Sign in** | Welcome screen, then Google or phone number and a 6-digit code | Bumble |
| **Onboarding** | 7 steps, one question each: name and birthday (18+ only), what you make, who you want to work with, town, languages, how you work, one prompt. Skills, past work, voice prompt and selfie are on the Profile tab | Bumble BFF, Hinge |
| **Town** | "Use my current location" picks your town from GPS (only the town is kept, never your exact spot), or search any of ~7,200 Indian towns, old names included (Gurgaon, Bangalore). Popular cities before you type. Smooth 2–200 km distance slider | Bumble, Hinge |
| **Discover** | Photo-first cards with a headline ribbon, ordered by the matching engine. Swipe or tap Connect / Skip (with Connect and Skip stamps), Undo the last skip. Scroll inside a card; heart any photo or prompt and add a note. Filter chips: all, nearby, or a role you want. If fewer than 10 people are within your distance, people further away follow, nearest first (can be turned off in filters) | Inthecircle, Vampr, Tinder, Bumble, Hinge |
| **Matches** | If they already liked you, a match screen opens the collab space. The bell shows people who want to work with you | Bumble, Vampr, Inthecircle |
| **Rooms** | Matches list with "Your turn"; requests inbox; each chat is a collab space with a 3-step plan (say hi, agree on the idea, pick a public place) above like cards and meetup proposals | Inthecircle, Vampr, Hinge, Bumble |
| **Board** | Suggested creators, then project asks, finished collabs and events at public hubs | Inthecircle, Instagram |
| **Profile** | Your photo and stats, verification badges, basics, Discover filters, hidden words, preview your own card | Inthecircle, Bumble, Hinge |

Look: copied from the real app screenshots you picked, mostly Inthecircle: black background, full photos with a dark fade, a purple accent for your actions and green for matches, heavy system type, a floating tab bar.

### Not real yet
- **Sample data.** The Board's posts and events are made up. So are the 60 creators that `npm run db:seed` (in `../api`) adds to your local database. Photos are free Unsplash pictures (unsplash.com/license) standing in for uploads; the people in them are not these creators. Reels are small public test clips, not anyone's work.
- **Selfie.** The photo is stored on the phone and marked "pending". There is no liveness or face check yet; that needs the backend and a vendor.
- **Voice prompt.** Recorded and stored on the phone only.
- **Chat messages** stay on your phone; the other person doesn't get them yet.
- **Sample people live around Indore.** Pick a town there (or turn on online collabs) to see them in Discover.

Town data © [GeoNames](https://www.geonames.org), CC BY 4.0.

## Run it on your phone with Expo Go (no Android Studio or Xcode needed)

Expo Go is a free app that runs this project straight from your computer. Changes you save show up on the phone in a second or two.

### What you need, once
1. **Node.js 22.13 or newer** (22 LTS or 24 LTS) on your computer ([nodejs.org](https://nodejs.org), LTS). Check with `node -v`.
2. **Expo Go** on your phone, the latest version: [Play Store](https://play.google.com/store/apps/details?id=host.exp.exponent) or [App Store](https://apps.apple.com/app/expo-go/id982107779). This project uses Expo SDK 58, and Expo Go only opens the SDK it was built for, so update it if it's old.
3. This repo cloned on your computer.

### Every time
From the repo root:

```bash
cd mobile
npm install
npx expo start
```

`npm install` is only needed the first time and after pulling new changes. A QR code appears in the terminal. Then:

| Where | What to do |
|---|---|
| **Android phone** | Open Expo Go, tap *Scan QR code*, scan the code in the terminal |
| **iPhone** | Point the Camera app at the QR code, tap the banner that opens Expo Go |
| **Browser** | Press `w` in the terminal |

The first load takes about a minute while the app is built. You start at onboarding, because each phone saves its own profile.

### While it's running
- Press `r` in the terminal to reload the app; shake the phone for the developer menu.
- Edit any file in `src/` and save: the phone updates by itself.
- Press `Ctrl+C` in the terminal to stop.
- To start over inside the app, go to **Profile → Start over**.

### If something goes wrong
| Problem | Fix |
|---|---|
| `npx expo start` asks *"Need to install the following packages: expo"* | You're in the wrong folder. Press `Ctrl+C`, `cd` into `mobile`, and run it again |
| Phone can't connect, or loads forever | Phone and computer must be on the **same Wi-Fi**. Office, college or hotel Wi-Fi often blocks this: run `npx expo start --tunnel` instead (say yes if it offers to install a package) |
| *"Project is incompatible with this version of Expo Go"* | Update Expo Go from the store |
| *"Port 8081 is being used"* | Say yes to the other port it offers, or pick one: `npx expo start --port 8095` |
| Expo asks you to sign in | Run `npx expo start --offline` |
| Old screens or strange errors after pulling | Run `npx expo start --clear` to rebuild from scratch |

## Checks

```bash
npm test           # unit tests for matching and swipe/match/chat rules (plain Node)
npm run typecheck  # TypeScript
npx expo lint      # ESLint (includes React Compiler rules)
```

## Project map

```
src/
├── app/                    routes only (Expo Router). Each file is one line that
│   │                       re-exports a screen from src/features.
│   ├── _layout.tsx         providers, gestures, onboarding guard
│   ├── (tabs)/             Discover, Board, Rooms, Profile
│   ├── creator/[id].tsx    full profile (/creator/me previews yours)
│   ├── chat/[id].tsx       a chat
│   └── onboarding.tsx
├── features/               one folder per area of the app
│   ├── discover/           SwipeDeck (gestures only), CreatorSwipeCard, LikeSheet
│   ├── creator/            profile sections, media (reel, voice), detail screen, format helpers
│   ├── onboarding/         steps, BasicsEditor, VoiceRecorder, SelfieCapture
│   ├── rooms/              matches, requests, chat
│   ├── posts/              Board tab: projects, collabs, events
│   └── profile/
├── ui/                     design system: theme tokens, Text, Button, Chip, Sheet, Icon…
├── state/                  app state
│   ├── activity-logic.ts   swipe / match / chat rules: pure functions + tests
│   ├── activity.tsx        React wrapper: saves them on the device, sends swipes to the API
│   ├── discover.tsx        deck, requests and matches from the API
│   └── profile.tsx         "who am I"
├── matching/               the matching engine (pure TypeScript) + tests
├── domain/                 vocabularies (roles, skills, prompts…), places, hubs, types
└── data/                   sample creators, posts, events
```

## How to work on it

**Where does my change go?**

| I want to… | Edit |
|---|---|
| Change colours, spacing or type | `src/ui/theme.ts` |
| Add a reusable control | `src/ui/primitives.tsx`, export from `src/ui/index.ts` |
| Add an icon | the `ICONS` map in `src/ui/icon.tsx` |
| Change what a profile shows | `src/features/creator/sections.tsx` (cards and full profiles both use it) |
| Change how swiping feels | `src/features/discover/SwipeDeck.tsx` |
| Change who appears in Discover, or the order | `src/matching/score.ts` (order), `../api/src/modules/discover/service.ts` (who) |
| Change match / chat rules | `src/state/activity-logic.ts`, then add a test next to it |
| Add or reorder an onboarding step | the `STEPS` list at the bottom of `OnboardingScreen.tsx` |
| Add a role, skill, prompt or language | `src/domain/taxonomy.ts` |
| Change the town list | rebuild `src/domain/places-data.ts` with `scripts/build-places.mjs` (steps at its top). Never rename an existing town id: profiles store it |
| Add an old town name or a local-script name | `ALIASES` / `LOCAL_NAMES` in `src/domain/places.ts` |
| Add a screen | a screen in `src/features/<area>/`, a one-line route in `src/app/` |

### Rules
- **Routes stay thin.** `src/app` files only re-export a screen. Logic lives in `src/features`.
- **Rules are pure.** Matching and activity logic never import React, so they're unit-tested in plain Node and can move to the server unchanged.
- **Every score comes with reasons.** The app must always be able to say why someone is in your deck.
- **Locations are coarse.** Only distance bands are shown, never kilometres (ADR-003). Meetups are only proposed at public hubs (ADR-005).
- **Store IDs, not text.** Roles, languages, skills and places are saved as IDs; labels are for display, so the app can be translated later.
- **Use the tokens.** Screens never hard-code a colour or size; read them from `@/ui`.
- **System fonts only.** Indian scripts render with no font files bundled.
- **Never hand-edit `ios/` or `android/`.** They're generated; native settings (camera, microphone permissions) live in `app.json`.

### Saved data
Stored with AsyncStorage under `velora.me.v2` (your profile) and `velora.activity.v1` (swipes, matches, chats). If you change the shape of either, bump the key so old data on testers' phones is ignored.
