-- ============================================================
-- CLOSR CRM UPGRADE — offers, leads pipeline, GHL integration
-- Run this ONCE in Supabase SQL Editor, AFTER schema.sql.
-- (Fresh installs: run schema.sql, seed.sql, then this file.)
-- ============================================================

-- ---------- LEAD PIPELINE ----------
create type public.lead_status as enum
  ('new', 'contacted', 'call_booked', 'closed_won', 'closed_lost');

-- What the business is selling (gives leads a default sale amount).
create table public.offers (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  price_cents bigint not null default 0,
  description text not null default '',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Webhook tokens: one per match (business ↔ closer pairing).
-- GoHighLevel / Zapier / anything POSTs to the edge function with this token
-- and the resulting deals credit the right closer automatically.
create table public.integrations (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.profiles(id) on delete cascade,
  match_id uuid not null unique references public.matches(id) on delete cascade,
  token uuid not null unique default gen_random_uuid(),
  source text not null default 'ghl',
  created_at timestamptz not null default now()
);

-- The leads closers work.
create table public.leads (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.profiles(id) on delete cascade,
  offer_id uuid references public.offers(id) on delete set null,
  match_id uuid references public.matches(id) on delete set null, -- assigned closer
  name text not null,
  email text,
  phone text,
  status public.lead_status not null default 'new',
  amount_cents bigint,           -- final sale amount (falls back to offer price)
  external_id text,              -- GHL contact/opportunity id (dedupe key)
  source text not null default 'manual',   -- 'manual' | 'ghl'
  note text,
  deal_id uuid references public.deals(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Dedupe webhook re-sends per business.
create unique index leads_external_uniq
  on public.leads (business_id, external_id) where external_id is not null;

-- ---------- THE MONEY TRIGGER ----------
-- The moment a lead becomes closed_won, the deal is created and the
-- platform residual is computed + ledgered (via the existing deal triggers).
create or replace function public.lead_won()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  sale bigint;
  new_deal uuid;
begin
  if new.status = 'closed_won' and coalesce(old.status, 'new') <> 'closed_won'
     and new.deal_id is null then
    if new.match_id is null then
      raise exception 'This lead has no assigned closer (match) — assign one before closing.';
    end if;
    sale := coalesce(
      nullif(new.amount_cents, 0),
      (select nullif(o.price_cents, 0) from public.offers o where o.id = new.offer_id)
    );
    if sale is null or sale <= 0 then
      raise exception 'Set a sale amount (or an offer price) before marking closed-won.';
    end if;
    insert into public.deals (match_id, amount_cents, note, created_by)
    values (new.match_id, sale, 'Lead: ' || new.name, null)
    returning id into new_deal;
    new.deal_id := new_deal;
    new.amount_cents := sale;
  end if;
  new.updated_at := now();
  return new;
end $$;

create trigger lead_won_trigger before insert or update on public.leads
  for each row execute function public.lead_won();

-- ---------- ROW LEVEL SECURITY ----------
alter table public.offers enable row level security;
alter table public.integrations enable row level security;
alter table public.leads enable row level security;

-- offers: business owns theirs; matched closers + admin can read
create policy "business manages own offers" on public.offers
  for all using (business_id = auth.uid() or public.my_role() = 'admin')
  with check (business_id = auth.uid() or public.my_role() = 'admin');
create policy "closers read offers of their businesses" on public.offers
  for select using (exists (
    select 1 from public.matches m
    join public.closers c on c.id = m.closer_id
    where m.business_id = offers.business_id and c.profile_id = auth.uid()
  ));

-- integrations: the business and admin
create policy "own integrations" on public.integrations
  for all using (business_id = auth.uid() or public.my_role() = 'admin')
  with check (business_id = auth.uid() or public.my_role() = 'admin');

-- leads: business owns; assigned closer works them; admin sees all
create policy "business manages own leads" on public.leads
  for all using (business_id = auth.uid() or public.my_role() = 'admin')
  with check (business_id = auth.uid() or public.my_role() = 'admin');
create policy "closer reads assigned leads" on public.leads
  for select using (exists (
    select 1 from public.matches m
    join public.closers c on c.id = m.closer_id
    where m.id = leads.match_id and c.profile_id = auth.uid()
  ));
create policy "closer updates assigned leads" on public.leads
  for update using (exists (
    select 1 from public.matches m
    join public.closers c on c.id = m.closer_id
    where m.id = leads.match_id and c.profile_id = auth.uid()
  ));
