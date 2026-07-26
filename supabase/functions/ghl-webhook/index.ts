// ============================================================
// CLOSR — GoHighLevel webhook receiver (Supabase Edge Function)
//
// Deploy (no command line needed):
//   Supabase Dashboard → Edge Functions → Deploy a new function
//   → name it exactly:  ghl-webhook
//   → paste this whole file → Deploy.
//   Then (important): in the function's Details, turn OFF
//   "Enforce JWT verification" so GHL can call it with just the token.
//
// GHL (or Zapier, or anything) POSTs JSON to:
//   https://YOUR-PROJECT-REF.supabase.co/functions/v1/ghl-webhook?token=THE-TOKEN
// The token comes from the CLOSR app → HQ → Integrations (one per
// business↔closer match), so every sale credits the right closer.
//
// Accepted JSON body (all optional except name):
// {
//   "name": "Jane Prospect",          // or contact_name / full_name
//   "email": "jane@x.com",
//   "phone": "+15551234567",
//   "status": "won",                  // won|lost|booked|contacted|new
//   "amount": 8500,                   // sale amount in DOLLARS when won
//   "external_id": "ghl-opp-123"      // GHL opportunity id (prevents dupes)
// }
// ============================================================
// deno-lint-ignore-file no-explicit-any
import { createClient } from "npm:@supabase/supabase-js@2";

// Understands the status vocabulary of GHL, Salesforce, HubSpot, Pipedrive & co.
const STATUS_MAP: Record<string, string> = {
  new: "new",
  open: "new",
  prospecting: "new",
  qualification: "new",
  lead: "new",
  contacted: "contacted",
  working: "contacted",
  negotiation: "contacted",
  proposal: "contacted",
  booked: "call_booked",
  call_booked: "call_booked",
  appointment: "call_booked",
  appointment_scheduled: "call_booked",
  meeting_booked: "call_booked",
  demo: "call_booked",
  won: "closed_won",
  closed_won: "closed_won",
  closedwon: "closed_won",
  win: "closed_won",
  sale: "closed_won",
  purchased: "closed_won",
  lost: "closed_lost",
  closed_lost: "closed_lost",
  closedlost: "closed_lost",
  abandoned: "closed_lost",
  unqualified: "closed_lost",
};

const normStatus = (raw: unknown) =>
  STATUS_MAP[
    String(raw ?? "new").toLowerCase().trim().replace(/[\s-]+/g, "_")
  ] ?? "new";

Deno.serve(async (req) => {
  try {
    const url = new URL(req.url);
    const token = url.searchParams.get("token");
    if (!token) return json({ error: "Missing ?token=" }, 401);

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, // server-side only; never in the app
    );

    const { data: integ } = await supabase
      .from("integrations")
      .select("business_id, match_id")
      .eq("token", token)
      .maybeSingle();
    if (!integ) return json({ error: "Unknown token" }, 403);

    const body = await req.json().catch(() => ({} as any));
    // Field aliases across CRMs: GHL, Salesforce (Name/Amount/StageName),
    // HubSpot (dealname/amount/dealstage), Pipedrive, Zapier/Make custom maps.
    const name =
      body.name ?? body.Name ?? body.contact_name ?? body.full_name ??
      body.dealname ?? body.contact?.name ??
      ([body.FirstName ?? body.first_name, body.LastName ?? body.last_name]
        .filter(Boolean).join(" ") || null);
    if (!name) return json({ error: "Missing contact/deal name" }, 400);

    const status = normStatus(
      body.status ?? body.StageName ?? body.dealstage ?? body.stage
    );
    const rawAmount =
      body.amount ?? body.Amount ?? body.opportunity_value ??
      body.monetary_value ?? body.lead_value ?? body.value ?? null;
    const amountCents =
      rawAmount != null && rawAmount !== "" && !isNaN(Number(rawAmount))
        ? Math.round(Number(rawAmount) * 100)
        : null;
    const externalId =
      body.external_id ?? body.opportunity_id ?? body.opportunityId ??
      body.Id ?? body.deal_id ?? body.dealId ?? null;

    const record: Record<string, unknown> = {
      business_id: integ.business_id,
      match_id: integ.match_id,
      name: String(name),
      email: body.email ?? null,
      phone: body.phone ?? null,
      status,
      source: "ghl",
      external_id: externalId ? String(externalId) : null,
    };
    if (amountCents && amountCents > 0) record.amount_cents = amountCents;

    // Upsert on (business_id, external_id) when GHL sends an id — so stage
    // changes update the same lead instead of creating duplicates.
    let error;
    if (externalId) {
      const { data: existing } = await supabase
        .from("leads")
        .select("id")
        .eq("business_id", integ.business_id)
        .eq("external_id", String(externalId))
        .maybeSingle();
      if (existing) {
        ({ error } = await supabase.from("leads").update(record).eq("id", existing.id));
      } else {
        ({ error } = await supabase.from("leads").insert(record));
      }
    } else {
      ({ error } = await supabase.from("leads").insert(record));
    }

    if (error) return json({ error: error.message }, 422);

    // Heartbeat: record that this connection is alive and reporting.
    await supabase
      .from("integrations")
      .update({ last_event_at: new Date().toISOString() })
      .eq("token", token);

    return json({ ok: true, status });
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});

function json(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
