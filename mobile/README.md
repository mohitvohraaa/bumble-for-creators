# Velora mobile app

The Android + iOS app, built with **Expo (SDK 58) + React Native + TypeScript**.

**Status: foundation.**

What works:
- 4-step onboarding
- A Discover feed ranked by the matching engine
- Creator detail pages with a "why you match" breakdown
- An editable profile
- Bottom tabs

Not built yet:
- Data: everything is **sample data**. There is no backend and no login yet.
- Posts and Rooms are placeholders.

## Run it (no Android Studio or Xcode needed)

### Before you start

| You need | Notes |
|---|---|
| **Node.js 20 or newer** | Already on your Mac |
| **Expo Go** | Install it on your phone from the Play Store or App Store |

### Start the app

```bash
cd mobile
npm install
npx expo start
```

### Open it

| Where | What to do |
|---|---|
| **Android phone** | Open Expo Go → *Scan QR code* → scan the code in the terminal |
| **iPhone** | Point the Camera app at the QR code → tap the banner |
| **Browser** | Press `w` in the terminal |

Your phone and Mac must be on the **same Wi-Fi**. If they can't connect (office or college Wi-Fi often blocks this), use:

```bash
npx expo start --tunnel
```

Save a file and the app reloads on your phone in about a second.

## Checks

```bash
npm test           # matching engine unit tests (plain Node, no phone needed)
npm run typecheck  # TypeScript
npx expo lint      # ESLint
```

## Project map

```
src/
├── app/                     ← every file here is a screen (Expo Router)
│   ├── _layout.tsx          root: providers + onboarding guard
│   ├── onboarding.tsx       4-step profile setup
│   ├── (tabs)/              the bottom tab bar
│   │   ├── _layout.tsx
│   │   ├── index.tsx        Discover
│   │   ├── posts.tsx        placeholder
│   │   ├── rooms.tsx        placeholder
│   │   └── profile.tsx
│   └── creator/[id].tsx     creator detail (dynamic route)
├── components/              reusable UI: Text, Button, Chip, Card, Avatar, Icon…
├── theme/tokens.ts          design system: colours, spacing, type, radius
├── domain/                  vocabularies (roles, languages, terms), places, types
├── matching/                the matching engine (pure TypeScript) + tests
├── data/                    sample creators (fictional)
└── state/profile.tsx        "who am I", saved on the device
```

## Design rules

These are worth keeping as the app grows.

### Matching engine (`src/matching/`)
- **No UI code.** The engine never imports React, so the same code can later move to the server unchanged.
- **Every score comes with reasons.**
- **Locations are coarse.** Distances are only ever shown as bands (ADR-003 in the root README).

### Storage
- **Store IDs, not text.** Roles, languages and places are saved as IDs; their labels are only for display. That's what makes translating the app possible later.

### Styling
- **Use the design tokens.** Screens never hard-code colours or sizes.
- **System fonts only.** Indian scripts render with no font files bundled.

### Native code
- **Never hand-edit `ios/` or `android/`.** These folders are generated. Native settings live in `app.json`.
