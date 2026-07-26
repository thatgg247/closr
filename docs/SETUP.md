# CLOSR — Setup Guide (start here)

You're holding a real, store-ready mobile app: one codebase that runs natively
on iPhone AND Android, backed by a real cloud database (Supabase/Postgres)
with logins, security rules, and your commission ledger.

Total setup time: about 30 minutes. No coding required for steps 1–3.

---

## Step 1 — Create your free database (Supabase) ~10 min

1. Go to https://supabase.com → "Start your project" → sign up (free).
2. Create a **New project**. Name it `closr`. Pick a strong database password
   (save it somewhere) and a region near you (e.g. West US).
3. When the project finishes setting up, open **SQL Editor** (left sidebar).
4. Open the file `supabase/schema.sql` from this project, copy ALL of it,
   paste it into the SQL editor, press **Run**. You should see "Success".
5. Do the same with `supabase/seed.sql` — this loads the 10 demo closers.
   (Swap in your real closers later via Table Editor → `closers`.)

## Step 2 — Connect the app to your database ~2 min

1. In Supabase: **Project Settings → API**. You need two values:
   - **Project URL** (looks like `https://abcd1234.supabase.co`)
   - **anon / public key** (a long string — this one is safe to put in an app)
2. In this project folder, copy `.env.example` to a new file named `.env`
   and paste those two values in.

## Step 3 — Make yourself the Owner (admin) ~2 min

1. Run the app (Step 4), tap **Create account**, sign up with your email.
2. Back in Supabase **SQL Editor**, run (with your email):

   ```sql
   update public.profiles set role = 'admin' where email = 'mrsbarnes718@gmail.com';
   ```

3. Sign out and back in → you now have the 👑 **HQ** tab with earnings,
   pipeline, roster, and your commission settings.

   Tip: while testing, you can turn off email confirmation in Supabase →
   Authentication → Providers → Email → "Confirm email" so signups are instant.

## Step 4 — Run the app on your phone ~10 min

1. Install Node.js (https://nodejs.org, LTS version) on your computer.
2. In this project folder run:

   ```
   npm install
   npx expo start
   ```

3. Install the **Expo Go** app on your phone (App Store / Play Store),
   then scan the QR code in the terminal. The app opens on your phone,
   live, against your real database.

## How the three roles work

| Role | Who | What they see |
|---|---|---|
| **admin** | You (Tyara) | 👑 HQ: total back-end earned, fees vs residuals chart, full pipeline, roster performance, commission settings — plus all the business tabs |
| **business** | Your clients | 🔥 Discover (swipe deck) → 💘 Matches (call → fee → activate) → 💰 Deals (log sales, see the platform cut) |
| **closer** | Your closers | 🎯 Portal: their card, their clients, their deals |

To link a closer's login to their roster card: after they sign up, in Supabase
Table Editor → `closers` → their row → set `profile_id` to their id from the
`profiles` table.

## Where the money math lives

- Placement fee and residual % are stored in the `app_settings` table and
  editable from your HQ tab. Changes apply to NEW matches/deals (existing
  ones keep the terms they were made under — that's deliberate).
- Every fee collection and every deal writes a row to the `payments` ledger.
  Your HQ chart reads from that ledger. Nothing is hardcoded in the app.
- Stripe is NOT wired yet (by design — you chose placeholder). The ledger
  already records what's owed, so flipping Stripe on later doesn't change
  your data model. See `src/services/payments.ts` and docs/PUBLISHING.md.
