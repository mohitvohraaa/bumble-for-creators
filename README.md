# Bumble for Creators *(working title)*

**An India-first mobile app where emerging creators in small towns find nearby collaborators and make content together.**

Provisional brand names: **Velora**, **Coterie**, **Avela**.

> Status: **foundation built.** The app skeleton (onboarding, a Discover feed ranked by matching v0, creator profiles) runs on sample data. See [`mobile/`](mobile/README.md) for how to run it on your phone. This README records the product direction and the architecture decisions made so far, and the ones still open.

---

## Table of contents

- [The product](#the-product)
- [Recommended stack](#recommended-stack)
- [Key architecture decisions](#key-architecture-decisions)
  - [ADR-001 · Cross-platform framework](#adr-001--cross-platform-framework-react-native--expo)
  - [ADR-002 · Backend shape](#adr-002--backend-shape-modular-monolith-on-postgres)
  - [ADR-003 · Location privacy](#adr-003--location-privacy-model)
  - [ADR-004 · Money](#adr-004--money-stays-out-of-the-pilot)
  - [ADR-005 · Age and safety](#adr-005--age-and-safety-posture)
  - [ADR-006 · Chat](#adr-006--chat-build-simple-dont-buy)
- [Core domain: two ways in, one pipeline](#core-domain-two-ways-in-one-pipeline)
- [System overview](#system-overview)
- [India-specific engineering](#india-specific-engineering)
- [AI features](#ai-features)
- [Compliance checklist](#compliance-checklist)
- [Pilot scope](#pilot-scope)
- [Open decisions](#open-decisions)
- [Competitive context](#competitive-context)

---

## The product

### Who it's for
Nano, micro and aspiring creators across Indian towns, languages and platforms:

- Hosts, videographers, photographers and editors
- Musicians and dancers
- Educators
- Food, fashion and fitness creators

**No follower minimum.**

### The problem
Today these creators find partners through cold DMs and WhatsApp groups. Nothing gives them a trusted path from **finding a partner** through **planning**, **meeting safely** and **finishing the content**.

### What we're building
- **Local discovery:** search by town, city, PIN code or district, with an adjustable radius and nearby "hubs" (colleges, cafés, studios).
- **Complementary-role matching:** a host finds a videographer and an editor; a musician finds a dancer.
- **Collaboration terms:** paid, barter or skill-swap, plus role, intent and availability.
- **Two ways to connect:** purposeful **project posts** and an **optional swipe** deck. Swipe is a feature, not the product.
- **Collab rooms:** after a match, one space for the brief, terms, schedule, chat and proof of completion.
- **Trust and safety:** approximate locations only, verification tiers, safe meetups at public hubs, and SOS.
- **India-native:** onboarding in regional languages, low-data Android, and WhatsApp sharing.

### North-star metric
**Completed collaborations:** content that was actually published, with proof.

### Go-to-market
Pilot in **one district and one niche** before expanding.

---

## Recommended stack

| Layer | Choice | Alternative |
|---|---|---|
| Mobile | **React Native + Expo** (Hermes, EAS Build, over-the-air updates) | Flutter, if the team knows Dart |
| Backend | **Modular monolith in TypeScript** (Hono or NestJS), hosted in Mumbai | Python / FastAPI |
| Database | **Postgres + PostGIS**, via Supabase in the Mumbai region | Self-managed RDS / Cloud SQL |
| Auth | **Phone OTP over WhatsApp, with SMS fallback**; Truecaller one-tap on Android | Firebase Auth |
| Realtime chat | Messages stored in Postgres, delivered by Supabase Realtime or a small WebSocket service | Stream / Sendbird (costly at scale) |
| Background jobs | pg-boss or Graphile Worker (run on Postgres, no Redis needed) | Inngest / Trigger.dev |
| Media | **Cloudflare R2** (no egress fees) plus on-the-fly image resizing | Supabase Storage |
| Search | Postgres filters and full-text search for the pilot | Typesense later |
| Push notifications | FCM and APNs, plus **WhatsApp utility templates** for critical alerts | — |
| Analytics and errors | PostHog (events, feature flags) and Sentry | Mixpanel, Crashlytics |
| Admin | Internal Next.js admin or Retool (moderation, verification, seeding) | — |
| Hosting | Cloud Run `asia-south1` (Mumbai) or AWS `ap-south-1` | Fly.io Mumbai |
| CI/CD | GitHub Actions, EAS Build and EAS Update; Maestro for end-to-end mobile tests | — |

---

## Key architecture decisions

### ADR-001 · Cross-platform framework: React Native + Expo

**Decision:** one codebase for Android and iOS, using React Native + Expo.

**Why:**
- **One language end to end.** The app, backend, admin panel and shared validation schemas are all TypeScript.
- **Over-the-air updates** through EAS Update, so fixes reach pilot users the same day without waiting for store review. During a one-district pilot, iteration speed matters more than raw performance.
- **Fast enough on cheap phones.** Reanimated and Gesture Handler keep the swipe deck smooth on budget Android devices.

**Alternatives:**
- **Flutter** is equally valid and slightly smoother on very low-end devices. Choose it if the team already knows Dart.
- **Two fully native apps** are ruled out at this stage.

---

### ADR-002 · Backend shape: modular monolith on Postgres

**Decision:** one deployable service, split into internal modules, on top of Postgres + PostGIS.

**Modules:** `identity` · `profiles` · `geo` · `discovery` · `posts` · `collab-rooms` · `messaging` · `safety` · `reviews` · `payments` · `notifications` · `admin`

**Why Postgres:**
- The data is relational: rooms, versioned terms, schedules and reviews.
- It is also geospatial.
- Firestore handles both badly.

**Rule: Supabase is managed Postgres, auth and storage, not our API.**
- The app talks only to our API. Clients never query tables directly, because a single row-level-security mistake could leak exact locations.
- **The one exception:** chat subscriptions go through Supabase Realtime, protected by row-level security.

**Background work:** an outbox pattern plus Postgres-backed job queues. No microservices.

---

### ADR-003 · Location privacy model

**Decision:** exact locations are never stored, never sent to other users, and never inferable.

> **Context:** dating apps have leaked user locations through trilateration: reading the displayed distance from several points and triangulating where someone is.

**What we store:**
- **No GPS coordinates.** Users pick their PIN code, town or locality from a local list. GPS is only used to *suggest* the choice.
- **An approximate area:** the PIN or locality centroid plus a small, fixed per-user random offset.
- **A coarse map cell:** an H3 cell at resolution 7, roughly 5 km².
- **LGD codes** (from the government's Local Government Directory) for district and sub-district.

**How distance works:**
- **Computed on the server only.**
- **Shown in bands:** `< 2 km` · `same town` · `same district` · `~40 km`.
- **Never sorted by exact distance**, because the order itself leaks it.
- **Discovery queries are rate-limited.**

**Meetups:**
- Exact places are shared **only inside a collab room**, once both people accept.
- They default to curated **public hubs**.

**Reference data (all free):**
- India Post PIN directory (data.gov.in)
- LGD codes
- datameet district boundaries

**Maps:** not needed for the MVP; a list plus hubs is cheaper and uses less data. If added later, use **Mappls or Ola Maps**, which are priced for India and show India's official borders. Showing those borders incorrectly is a legal issue.

---

### ADR-004 · Money stays out of the pilot

**Phase 1 (pilot):**
- Terms are recorded in the app: paid, barter or skill-swap.
- Payment happens directly between users through a **UPI deep link** (`upi://pay`).
- The app records "marked paid".
- We never hold money, which avoids:
  - RBI payment-aggregator rules
  - Payee KYC
  - TDS
  - GST invoicing
- **iOS caveat:** `upi://` is not handled reliably on iPhones, so link to specific apps (GPay, PhonePe, Paytm).

**Phase 2 (only once paid collabs actually happen):**
- Release-on-delivery escrow through **Razorpay Route** or **Cashfree split payments**.
- This brings payee KYC, Section 194-O TDS, and GST on our commission.

**Premium subscriptions** (boosts, verified badge):
- Must use Apple in-app purchase and Google Play Billing. Google offers user-choice billing in India.
- Use **RevenueCat** to handle both stores.
- Payments between creators for real-world services are exempt from store billing.

---

### ADR-005 · Age and safety posture

**Decision: 18+ only at launch.**

Under India's data protection law (DPDP), users under 18 require verifiable parental consent, and their behaviour can't be tracked or used for targeted ads. That risk is multiplied in a product built around meeting strangers. Many aspiring creators are 16–17, so expanding to minors should be a later, deliberate decision.

**Verification tiers:**

| Tier | How | Notes |
|---|---|---|
| 1. Phone | OTP | Required |
| 2. Social account | Instagram Login (Creator/Business accounts), Google OAuth for YouTube channel ownership, or a code placed in the bio and checked by an admin | Instagram's older API for personal accounts shut down in Dec 2024 |
| 3. Selfie liveness | HyperVerge, IDfy or similar | Unlocks meetups |
| 4. Government ID | DigiLocker | Only if payments ship. **Never store Aadhaar numbers**, only the verification result |

**Safety features:**
- Incoming first messages go to a **"requests"** folder instead of the inbox.
- **"Who can find or message me"** controls, including verified-only.
- Report and block.
- Meetup check-in, and a **"share my meetup"** link sent to a trusted contact over WhatsApp.
- An **SOS** button that shares live location with trusted contacts and calls **112**. We make no promises of police integration.
- **No end-to-end encryption for chat.** Reported messages must be reviewable when strangers meet in person. Messages are encrypted in transit and at rest, and users are told this.

**Positioning risk:** "swipe + nearby + meetups" may get reviewed as a dating app, and used as one. Mitigation: cards lead with **portfolio and role**, not face photos.

---

### ADR-006 · Chat: build simple, don't buy

**Decision:** build our own chat.

**Why:**
- Chat exists only for 1:1 matches and collab rooms, so volume is modest.
- Per-user pricing from Stream or Sendbird gets painful at scale.
- Buying would cost us the moderation hooks.

**What we build:**
- A messages table.
- Realtime delivery.
- A queue of unsent messages on the phone for flaky networks.

**Calls:** not built. Users can "continue on WhatsApp" once both agree; 100ms or LiveKit later if needed.

---

## Core domain: two ways in, one pipeline

Swipe and project posts are simply two ways to start the same **CollabRoom**.

```mermaid
flowchart LR
    S[Swipe deck] -->|mutual like| R((CollabRoom))
    P[Project post] -->|apply → accept| R
    R --> A[Proposed]
    A --> B[Terms agreed]
    B --> C[Scheduled]
    C --> D[Shoot done]
    D --> E[Delivered]
    E --> F[Published<br/>proof link]
    F --> G[Reviewed]
    A -.-> X[Cancelled]
    C -.-> X
    D -.-> Y[Disputed]
    E -.-> Y
```

**The room's state machine is the product.**
- Every analytics funnel event maps to a step in it.
- "Completed collaborations" is measured here.

**Terms are versioned and fixed.**
- Both people accept a specific version.
- Any edit creates a new version.

**Reviews are two-sided and blind.**
- Neither person sees the other's review until both have submitted.
- Reputation also uses facts: completion rate, no-show rate and response rate.

**Matching is rules first.** It scores:
- A **complementary-role matrix stored as data**
- Distance band
- Shared languages
- Overlapping availability
- Compatible terms
- Reliability and recency

Machine-learning or embedding-based matching (pgvector) waits until we have real completed collabs to learn from.

**Markets are configuration, not code.** Enabled districts, hubs, languages, niches and waitlists live in a `markets` table, so expanding beyond the pilot is a settings change.

### Main entities

```
User ─ Profile (roles[], niches[], languages[], linked platforms[])
     ─ Location (approx point, H3 cell, district_id, pin, radius pref, online_ok)
     ─ Availability ─ PortfolioItem ─ Verification
Post ─ Application
Swipe ─ Match
CollabRoom ─ Member ─ TermsVersion ─ ScheduleItem ─ Task ─ File ─ Message ─ Meetup
Review ─ Report ─ Block ─ Market ─ Hub
```

---

## System overview

```mermaid
flowchart TB
    subgraph Client
        APP[Expo app<br/>Android + iOS]
        WEB[Share pages<br/>OG previews + deep links]
        ADM[Admin console]
    end
    subgraph API["API (Mumbai)"]
        MONO[Modular monolith<br/>TypeScript]
        JOBS[Job workers<br/>pg-boss]
    end
    subgraph Data
        PG[(Postgres + PostGIS<br/>Supabase Mumbai)]
        RT[Realtime]
        R2[(Cloudflare R2<br/>+ image resize)]
    end
    subgraph External
        OTP[WhatsApp / SMS OTP<br/>DLT registered]
        PUSH[FCM / APNs]
        WA[WhatsApp templates]
        AI[LLM gateway]
        KYC[Liveness / DigiLocker]
    end
    APP --> MONO
    APP -. chat subscribe .-> RT
    WEB --> MONO
    ADM --> MONO
    MONO --> PG
    RT --> PG
    MONO --> R2
    JOBS --> PG
    JOBS --> PUSH
    JOBS --> WA
    MONO --> OTP
    MONO --> AI
    MONO --> KYC
```

---

## India-specific engineering

### Low-end Android
- Test on ₹7–10k devices (2–3 GB RAM, Android 8+) with 3G throttling.
- Keep the download size under ~20 MB.
- Offer a **data-saver mode**: no autoplay, low-resolution thumbnails.
- Use a persistent offline cache (TanStack Query + MMKV).

### Fonts
Use system fonts. Android ships Noto for Indian scripts, and bundling per-script fonts bloats the app.

### Localization
- ICU MessageFormat (i18next).
- Layouts that tolerate longer text; Tamil and Malayalam run long.
- A native-speaker review of every UI string. No raw machine translation.

### Search across scripts and spellings
Roles, niches and places are stored as **IDs with labels in each language**, not free text. That way Hinglish, "Indore" and "इंदौर" all resolve to the same entity.

### Voice
Voice input for onboarding (Sarvam or Bhashini). Optional chat translation between languages later.

### OTP
- Sending SMS in India requires **TRAI DLT registration** of the sender ID and templates. It takes weeks, so start early.
- WhatsApp OTP is often cheaper and delivers more reliably.

### Push reliability
Xiaomi, Oppo, Vivo and Realme phones aggressively kill background apps, so push notifications often don't arrive. Critical events (match, meetup reminder) also go out as opt-in **WhatsApp utility messages**.

### WhatsApp as the growth loop
- Every project post has a lightweight **web page with Open Graph previews**.
- Android App Links and iOS Universal Links open the app when it's installed.
- Firebase Dynamic Links shut down in Aug 2025. New installs are routed to the right post with **Branch**, or with our own links plus the Play Install Referrer.

### Media
- In the pilot, a portfolio is **links to existing Instagram/YouTube posts plus a few images**. We don't host video yet.
- Images are compressed on the device (WebP, ~1080px).
- Uploads are resumable.
- Uploads are scanned for NSFW content.

---

## AI features

AI is useful here, but not core to the pilot.

**Good uses:**
- Generating a brief or shot list from both profiles
- Writing bios in the user's language
- Classifying messages for scams and harassment
- Explaining why two people were matched

**Architecture:**
- Everything goes through **one internal LLM gateway**, so providers can be mixed. For example:
  - Claude Haiku for cheap classification
  - Claude Sonnet for briefs
  - An India-focused speech and translation provider (Sarvam or IndicTrans2)
- AI processing is disclosed in the DPDP consent notice.

---

## Compliance checklist

### DPDP Act 2023 and DPDP Rules (notified Nov 2025; most obligations phase in over ~18 months)
- [ ] Consent notice, available in Indian languages
- [ ] Account and data deletion
- [ ] Data-breach reporting to the regulator within 72 hours
- [ ] Location treated as personal data
- [ ] Rules for children's data (avoided by being 18+ only)

### IT Rules 2021 (check the latest amendments, including labelling of AI-generated content)
- [ ] Grievance officer appointed
- [ ] Complaints acknowledged within 24 hours and resolved within 15 days

### Apple App Store
- [ ] In-app account deletion
- [ ] Report, block and filtering for user-generated content (guideline 1.2)
- [ ] Sign in with Apple, or a similar privacy-focused option, if Google sign-in is offered

### Google Play
- [ ] In-app account deletion
- [ ] Data Safety form
- [ ] Justification for location access

### Hosting
- [ ] Data hosted in India (Mumbai) for speed and trust

---

## Pilot scope

### In the pilot
- Phone onboarding in **one language**
- Profiles with role, niche, portfolio links and terms preferences
- Location by PIN or locality, plus hubs
- Project posts and applications
- Collab rooms: brief, versioned terms, schedule, chat and completion proof
- Two-sided blind reviews
- Verification tiers 1–3
- Report and block, SOS, meetup check-in
- WhatsApp share links
- Admin console

### Later
- Swipe deck (phase 2)
- Escrow and payouts
- Video hosting
- Maps
- In-app calls
- Brand campaigns
- Machine-learning ranking
- Users under 18
- More languages
- Microservices

### Rough cost
- About **$100–300/month** for a few thousand users, mostly the database and OTP messages.
- App store accounts: Apple $99/year, Google $25 once.

---

## Open decisions

| # | Decision | Current leaning |
|---|---|---|
| 1 | Team's existing skills: React Native or Flutter, TypeScript or Python | React Native + TypeScript |
| 2 | Payment handling in v1? | No. UPI deep link only |
| 3 | 18+ only, or 16+ with parental consent? | 18+ |
| 4 | Swipe in the pilot, or project posts first? | Posts and rooms first, swipe in phase 2 |
| 5 | Pilot district, language and niche | **Not chosen** |
| 6 | Final brand name (Velora / Coterie / Avela) | **Not chosen** |

---

## Competitive context

There are direct competitors in India, so **we don't claim an empty market**. Verify each one's current status before making public claims.

**Direct, India:**
- Kollabr
- CollabMesh
- TBuddy
- LetsFAME
- PRsathi

**Direct, global or vertical-specific:**
- Inthecircle
- LINQ
- Tribal
- Swipehouse
- Vampr
- Creator Collab
- Collab Only
- ONUNDI
- coCreatr
- CoCreatea
- Contacto
- Inpose
- CreatorMaps
- and others

**Adjacent (creator ↔ brand):**
- Mela
- Oye Creators
- Influish
- Qoruz
- One Impression
- Collabstr
- and others

**Substitutes:**
- Instagram and YouTube co-author tools
- WhatsApp, Discord, Reddit and Facebook groups

**Hypotheses to test:** whether these are under-served:
- Small-town density
- Discovery in the user's own language
- Complementary-role matching
- Trust
- Completed collaborations
