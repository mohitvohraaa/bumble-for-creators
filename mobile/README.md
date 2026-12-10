# Velora mobile app

The Android + iOS app, built with **Expo (SDK 58) + React Native + TypeScript**.

**Status: clickable prototype on sample data.** There is no backend and no login yet; everything is saved on the device.

## What works

| Area | What you can do | Pattern borrowed from |
|---|---|---|
| **Onboarding** | 7 steps: name and roles, basics as a list, who you want to work with, skills and credits, two prompts, a voice prompt, a selfie | Hinge, Bumble, Vampr |
| **Discover** | Photo-first cards with a headline ribbon, ordered by the matching engine. Swipe or tap Connect / Skip (with Connect and Skip stamps), Undo the last skip. Scroll inside a card; heart any photo or prompt and add a note. Filter chips: all, nearby, or a role you want | Inthecircle, Vampr, Tinder, Bumble, Hinge |
| **Matches** | If they already liked you, a match screen opens the collab space. The bell shows people who want to work with you | Bumble, Vampr, Inthecircle |
| **Rooms** | Matches list with "Your turn"; requests inbox; each chat is a collab space with a 3-step plan (say hi, agree on the idea, pick a public place) above like cards and meetup proposals | Inthecircle, Vampr, Hinge, Bumble |
| **Board** | Suggested creators, then project asks, finished collabs and events at public hubs | Inthecircle, Instagram |
| **Profile** | Your photo and stats, verification badges, basics, Discover filters, hidden words, preview your own card | Inthecircle, Bumble, Hinge |

Look: copied from the real app screenshots you picked, mostly Inthecircle: black background, full photos with a dark fade, a purple accent for your actions and green for matches, heavy system type, a floating tab bar.

### Not real yet
- **Sample data.** 20 fictional creators, posts and events. Photos are free Unsplash pictures (unsplash.com/license) standing in for uploads; the people in them are not these creators. Reels are small public test clips, not anyone's work.
- **Selfie.** The photo is stored on the phone and marked "pending". There is no liveness or face check yet; that needs the backend and a vendor.
- **Voice prompt.** Recorded and stored on the phone only.
- **Likes you send** only become a match with sample creators who already "liked you". Nobody replies to chats.

## Run it (no Android Studio or Xcode needed)

```bash
cd mobile
npm install
npx expo start
```

| Where | What to do |
|---|---|
| **Android phone** | Open Expo Go → *Scan QR code* → scan the code in the terminal |
| **iPhone** | Point the Camera app at the QR code → tap the banner |
| **Browser** | Press `w` in the terminal |

- Phone and Mac must be on the **same Wi-Fi**. If they can't connect, use `npx expo start --tunnel`.
- If Expo asks you to sign in, use `npx expo start --offline`.
- To start over, go to **Profile → Start over**.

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
│   ├── discover/           SwipeDeck (gestures only), CreatorSwipeCard, LikeSheet, useDeck
│   ├── creator/            profile sections, media (reel, voice), detail screen, format helpers
│   ├── onboarding/         steps, BasicsEditor, VoiceRecorder, SelfieCapture
│   ├── rooms/              matches, requests, chat
│   ├── posts/              Board tab: projects, collabs, events
│   └── profile/
├── ui/                     design system: theme tokens, Text, Button, Chip, Sheet, Icon…
├── state/                  app state
│   ├── activity-logic.ts   swipe / match / chat rules: pure functions + tests
│   ├── activity.tsx        React wrapper that saves them on the device
│   └── profile.tsx         "who am I"
├── matching/               the matching engine (pure TypeScript) + tests
├── domain/                 vocabularies (roles, skills, prompts…), places, hubs, types
└── data/                   sample creators, posts, events, chats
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
| Change who appears in Discover, or the order | `src/matching/score.ts` (order), `src/features/discover/useDeck.ts` (filters) |
| Change match / chat rules | `src/state/activity-logic.ts`, then add a test next to it |
| Add or reorder an onboarding step | the `STEPS` list at the bottom of `OnboardingScreen.tsx` |
| Add a role, skill, prompt or language | `src/domain/taxonomy.ts` |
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
