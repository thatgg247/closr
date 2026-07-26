/**
 * ============================================================
 * STRIPE PLACEHOLDER
 * ============================================================
 * Money does NOT move through the app yet. Today the flow is:
 *   1. Business matches with a closer → app shows the placement fee.
 *   2. You collect the fee however you already do (invoice, Zelle, etc.).
 *   3. Someone taps "Placement fee collected" → the database records it
 *      in the `payments` table (type 'placement_fee', status 'paid').
 *   4. Every logged deal auto-creates a 'residual' payment row (status
 *      'pending') for your cut — your HQ tab reads from that ledger.
 *
 * WHEN YOU'RE READY FOR STRIPE (docs/PUBLISHING.md has the checklist):
 *   - npm install @stripe/stripe-react-native
 *   - Create a Supabase Edge Function that creates a PaymentIntent with
 *     your STRIPE_SECRET_KEY (never put the secret key in this app).
 *   - Replace collectPlacementFee() below with the PaymentSheet flow.
 *   - Add a Stripe webhook → Supabase Edge Function that flips the
 *     payments row to status 'paid' and stores stripe_payment_intent_id.
 */
import { setMatchStatus } from './api';

export async function collectPlacementFee(matchId: string): Promise<{ ok: boolean }> {
  // TODO(STRIPE): replace with PaymentSheet checkout. For now this simply
  // records that the fee was collected outside the app.
  await setMatchStatus(matchId, 'fee_paid');
  return { ok: true };
}

export async function requestResidualPayout(): Promise<{ ok: boolean }> {
  // TODO(STRIPE): invoice residuals via Stripe Billing.
  return { ok: true };
}
