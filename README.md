# CLOSR 💘💰

**Swipe right on revenue.** A dating-app-style marketplace where businesses
swipe on Tyara's vetted sales closers — and the house takes a placement fee
plus a residual on every deal closed.

One React Native (Expo) codebase → native iPhone + Android apps, backed by a
real Supabase (Postgres) database with authentication and row-level security.

## Quick start

1. **`docs/SETUP.md`** — create the free database, paste in the SQL, run the
   app on your phone in ~30 minutes.
2. **`docs/PUBLISHING.md`** — get it on the App Store and Google Play.

## What's inside

```
App.tsx                     app shell: auth gate + role-based tabs
src/
  lib/supabase.ts           database client (keys come from .env)
  lib/theme.ts              CLOSR dark/rose design tokens
  types.ts                  data model types
  context/AuthContext.tsx   login/signup/session state
  services/api.ts           every database read/write in one place
  services/payments.ts      ⚠️ STRIPE PLACEHOLDER — swap-in point for real payments
  components/SwipeDeck.tsx  the Tinder-style card deck (native gestures)
  components/ui.tsx         shared buttons/cards/chips/avatars
  screens/
    AuthScreen.tsx          sign in / create account (business or closer)
    business/               Discover (swipe) · Matches (pipeline) · Deals (log sales)
    closer/                 Closer Portal (their clients + deals)
    admin/HQScreen.tsx      👑 Owner HQ: earnings, chart, pipeline, settings
supabase/
  schema.sql                full database: tables, triggers, security rules
  seed.sql                  10 demo closers (replace with your roster)
docs/
  SETUP.md                  step-by-step setup (no coding)
  PUBLISHING.md             App Store / Google Play / Stripe checklist
```

## The money model (all enforced in the database)

- **Placement fee** (default $497) — snapshotted onto every match the moment
  it's made, recorded in the `payments` ledger when collected.
- **Residual** (default 5%) — a database trigger computes your cut on every
  deal the instant it's logged. No client-side math to trust.
- Both numbers are editable live from the HQ tab (admin only, enforced by
  row-level security).

## Roles

- **admin** (you) — HQ dashboard + everything else
- **business** — swipes, matches, pays the fee, logs deals
- **closer** — sees their matches and deals in their Portal
