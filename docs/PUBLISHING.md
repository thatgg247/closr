# CLOSR — Publishing to the App Store & Google Play

This app is built with Expo (React Native), the standard way to ship one
codebase to both stores. Publishing uses **EAS** (Expo Application Services),
which builds the iOS/Android binaries in the cloud — you don't need a Mac.

## What you need first (accounts only you can own)

| | Cost | Where |
|---|---|---|
| Apple Developer Program | $99/year | https://developer.apple.com/programs/enroll |
| Google Play Console | $25 one-time | https://play.google.com/console/signup |
| Expo account | Free | https://expo.dev/signup |

Apple enrollment can take a day or two to approve. Start it early.

## One-time project setup

```bash
npm install -g eas-cli
eas login
eas init          # links this project to your Expo account
eas build:configure
```

The app's identity is already set in `app.json`:
- iOS bundle ID: `com.tyara.closr`
- Android package: `com.tyara.closr`

(If you want a different one, change it BEFORE your first build.)

Also set your Supabase env vars for cloud builds:

```bash
eas env:create --name EXPO_PUBLIC_SUPABASE_URL --value "https://YOUR-REF.supabase.co"
eas env:create --name EXPO_PUBLIC_SUPABASE_ANON_KEY --value "YOUR-ANON-KEY"
```

## Android (do this one first — it's easier)

```bash
eas build --platform android --profile production
```

Then either submit automatically:

```bash
eas submit --platform android
```

…or download the `.aab` file and upload it in Play Console → your app →
Production → Create release. You'll also fill out: app name (CLOSR),
description, screenshots (phone screenshots of Discover/Matches/HQ work
great), a 512×512 icon, privacy policy URL, and the content-rating
questionnaire. First review usually takes a few days, and Google requires
a small closed-testing round for brand-new personal accounts.

## iOS

```bash
eas build --platform ios --profile production   # EAS walks you through certificates
eas submit --platform ios
```

Then in App Store Connect (https://appstoreconnect.apple.com):
create the app record (name CLOSR, bundle `com.tyara.closr`), add
screenshots, description, keywords, support URL, and privacy details,
then submit for review. Apple review is typically 1–3 days.

### App review notes (avoid rejections)

- Provide a **demo login** for reviewers (make a test business account and
  put its email/password in the "App Review Information" notes box).
- You'll need a **privacy policy URL** for both stores. A simple page
  covering what you collect (email, name, deal amounts) is enough;
  free generators exist, or host a page on your site.
- Because payments happen OUTSIDE the app right now (placement fee is
  recorded, not charged), you are not selling digital goods — so Apple's
  in-app-purchase rules don't apply. When you add Stripe later, you're
  charging for a real-world service (sales closing), which Apple allows
  via external payment processors — same category as Uber/Fiverr.

## Updating the app later

Small JS-only changes can ship instantly without store review:

```bash
eas update
```

New store builds (version bumps) only when you change native config.

## When you're ready to turn Stripe on

1. Create a Stripe account → get publishable + secret keys.
2. `npm install @stripe/stripe-react-native`
3. Add a Supabase **Edge Function** `create-payment-intent` that uses your
   STRIPE_SECRET_KEY (stored as a Supabase secret, never in the app).
4. In `src/services/payments.ts`, replace `collectPlacementFee()` with the
   PaymentSheet flow (the file has TODO markers showing exactly where).
5. Add a Stripe webhook → Edge Function that marks the `payments` row
   `paid` and stores `stripe_payment_intent_id`.
6. In `supabase/schema.sql`'s `fee_payment_row()` note: switch the fee row
   to be created as `'pending'` so the webhook is what flips it to paid.

I can build steps 3–6 for you when you have the Stripe account — just ask.
