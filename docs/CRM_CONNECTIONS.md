# Connecting ANY CRM to CLOSR

CLOSR has one universal connector: a webhook link (from 👑 HQ → CRM
connections) that any system can POST a closed sale to. The receiver
speaks the field names of GoHighLevel, Salesforce, HubSpot, and Pipedrive
out of the box, and anything else can be mapped through Zapier or Make.

Prerequisites (one time, from GHL_SETUP.md): run `upgrade_crm.sql`, deploy
the `ghl-webhook` edge function, turn off its JWT verification. Then
generate a link per business↔closer pairing in HQ.

The link looks like:
`https://YOUR-REF.supabase.co/functions/v1/ghl-webhook?token=SECRET`
Treat it like a password.

## What every CRM needs to send (JSON body)

| Field | Required? | Notes |
|---|---|---|
| `name` | yes | contact or deal name (`Name`, `dealname`, `contact_name`, First+Last also accepted) |
| `status` | recommended | `won` logs the deal; also understands `Closed Won`, `closedwon`, `lost`, `booked`, etc. |
| `amount` | recommended | sale amount in dollars (`Amount`, `lead_value`, `monetary_value`, `value` accepted) |
| `email`, `phone` | optional | contact info |
| `external_id` | recommended | the CRM's opportunity/deal id — prevents duplicate deals on re-sends (`Id`, `opportunity_id`, `deal_id` accepted) |

If `amount` is missing on a win, the business's offer price is used. If both
are missing the webhook refuses (no $0 deals — protects your cut).

## GoHighLevel

Full walkthrough in `docs/GHL_SETUP.md` (workflow → Custom Webhook on
Opportunity Won).

## Salesforce

Two routes — use A unless the client has a Salesforce admin on staff.

**Route A — Zapier (recommended, ~10 min, no Salesforce admin needed):**
1. In Zapier: Create Zap → Trigger: **Salesforce → Updated Field on Record**
   → Object: Opportunity → Field: Stage.
2. Add a Filter step: only continue if Stage = **Closed Won**.
3. Action: **Webhooks by Zapier → POST** → URL = your CLOSR link →
   Payload type JSON → Data:
   - `name` → Opportunity Name (or Contact Name)
   - `status` → `won`
   - `amount` → Amount
   - `external_id` → Opportunity ID
4. Turn the Zap on. Done.

**Route B — native Salesforce Flow (no Zapier, needs admin comfort):**
1. Setup → Flows → New Flow → **Record-Triggered Flow** on Opportunity,
   run when updated, condition `StageName = Closed Won`.
2. Add an **HTTP Callout** action (Flow's HTTP Callout / External Service):
   POST to the CLOSR link, JSON body mapping `name` = {!$Record.Name},
   `status` = "won", `amount` = {!$Record.Amount},
   `external_id` = {!$Record.Id}.
3. Activate the flow.

## HubSpot

1. (Requires Operations Hub / workflows with webhook actions.)
   Automation → Workflows → Deal-based workflow → enrollment: Deal stage
   is **Closed Won**.
2. Action: **Send a webhook** → POST → your CLOSR link. HubSpot sends the
   deal's properties; CLOSR reads `dealname`, `amount`, `dealstage` natively.
   If you use "customize request body", map name/status/amount/external_id
   as in the table above.
3. If the client's HubSpot tier lacks webhook actions → use the Zapier
   route (Trigger: Deal stage changed → Filter: Closed Won → POST).

## Pipedrive / Close / Follow Up Boss / anything else

Zapier or Make: Trigger = "deal moved to stage Won" (every CRM has one) →
Filter → Webhooks POST to your CLOSR link with the JSON fields above.
That's the whole recipe; it works for any tool with a Zapier integration —
which is effectively all of them.

## Testing any connection

POST this to the link (Zapier test button, or any HTTP tool):

```json
{ "name": "Test Buyer", "status": "won", "amount": 5000, "external_id": "test-123" }
```

Expected: a $5,000 deal appears in CLOSR within seconds, with the platform
cut in HQ. Re-sending the same `external_id` must NOT create a second deal.

## The honest limits (so you're never surprised)

- **Push, not pull.** CRMs push events to CLOSR; CLOSR doesn't log into
  the client's CRM and read their whole pipeline. That's a feature — you
  never hold their CRM credentials — but it means the connection only knows
  what the workflow sends.
- Deals log with whatever amount the CRM sends. The endgame for bulletproof
  collection is Stripe pulling your % automatically — the placeholder for
  that is already in the code; say the word when you have a Stripe account.
