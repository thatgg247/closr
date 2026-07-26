# Connecting GoHighLevel to CLOSR

When this is set up, a sale marked **won** in GHL logs itself in CLOSR —
deal, closer credit, and your platform cut — with zero manual entry.
It also streams new leads and stage changes into the CLOSR pipeline.

## One-time: upgrade the database (~3 min)

In Supabase → SQL Editor, paste and Run the whole file
`supabase/upgrade_crm.sql`. (Run it once, after schema.sql/seed.sql.)
This adds offers, the leads pipeline, and integration tokens.

## One-time: deploy the webhook receiver (~5 min, no command line)

1. Supabase Dashboard → **Edge Functions** → **Deploy a new function**
   (use the dashboard editor option).
2. Name it exactly: `ghl-webhook`
3. Paste the entire contents of `supabase/functions/ghl-webhook/index.ts`
   and click **Deploy**.
4. Open the function's settings and **turn OFF "Enforce JWT verification"**
   — the function does its own token check; GHL can't send Supabase JWTs.

## Per closer-client pairing: get the link (~1 min)

In the CLOSR app → 👑 **HQ** → **GoHighLevel connections** → tap
**Generate webhook link** next to the business↔closer pairing. Copy the
full URL (it contains that pairing's secret token — treat it like a
password; anyone with it can log leads for that pairing).

## In GoHighLevel (~5 min per client)

1. Go to **Automation → Workflows → Create Workflow**.
2. **Trigger:** Opportunity Status Changed → filter: status is **Won**
   (or Pipeline Stage Changed to your "closed" stage).
3. **Action:** **Custom Webhook** — Method **POST**, URL = the link from HQ.
4. In the webhook's custom data / body, map these fields:

   | Key | Value (GHL merge tag) |
   |---|---|
   | `name` | `{{contact.name}}` |
   | `email` | `{{contact.email}}` |
   | `phone` | `{{contact.phone}}` |
   | `status` | `won` |
   | `amount` | `{{opportunity.lead_value}}` (or `{{opportunity.monetary_value}}` — dollars) |
   | `external_id` | `{{opportunity.id}}` |

5. Save + publish the workflow. Done — every won opportunity now logs a
   deal in CLOSR and your residual hits the HQ ledger instantly.

Optional: create a second workflow with trigger "Opportunity Created" and
`"status": "new"` in the body — then new GHL leads appear in the CLOSR
pipeline too, so closers can work everything from one place. Because
`external_id` is sent, stage changes update the same lead — no duplicates.

## Statuses the webhook understands

`new`, `open` → New · `contacted` → Contacted · `booked`, `appointment`,
`call_booked` → Call booked · `won`, `closed_won`, `win` → **Closed (logs the
deal + your cut)** · `lost`, `closed_lost`, `abandoned` → Lost

If `amount` is missing on a win, CLOSR falls back to the business's offer
price. If there's no offer price either, the webhook returns an error rather
than logging a $0 sale — by design, so your cut is never computed on zero.

## Testing without GHL

Any tool that can POST JSON works (Zapier, Make, curl). Body:

```json
{ "name": "Test Person", "status": "won", "amount": 5000, "external_id": "test-1" }
```

POST it to your webhook URL — a $5,000 deal should appear in CLOSR with
your residual in HQ.
