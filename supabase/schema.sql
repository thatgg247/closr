-- ============================================================
-- CLOSR — full database schema for Supabase (Postgres)
-- Paste this whole file into: Supabase Dashboard → SQL Editor → Run
-- Safe to run once on a fresh project.
-- ============================================================

-- ---------- ENUMS ----------
create type public.user_role as enum ('admin', 'business', 'closer');
create type public.match_status as enum ('new', 'intro_call', 'fee_paid', 'active', 'ended');
create type public.payment_type as enum ('placement_fee', 'residual');
create type public.payment_status as enum ('pending', 'paid', 'waived');

-- ---------- PROFILES (one row per login) ----------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role public.user_role not null default 'business',
  full_name text not null default '',
  company_name text,                -- for businesses
  email text not null default '',
  created_at timestamptz not null default now()
);

-- Auto-create a profile whenever someone signs up.
-- Reads role / names from the signup metadata the app sends.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, role, full_name, company_name, email)
  values (
    new.id,
    coalesce((new.raw_user_meta_data->>'role')::public.user_role, 'business'),
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    new.raw_user_meta_data->>'company_name',
    coalesce(new.email, '')
  );
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- APP SETTINGS (single row — Tyara's commission terms) ----------
create table public.app_settings (
  id int primary key default 1 check (id = 1),
  placement_fee_cents int not null default 49700,   -- $497
  residual_pct numeric(5,2) not null default 5.00,  -- 5% of every deal
  updated_at timestamptz not null default now()
);
insert into public.app_settings (id) values (1);

-- ---------- CLOSERS (the roster) ----------
create table public.closers (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid unique references public.profiles(id) on delete set null, -- closer's login, once they sign up
  name text not null,
  initials text not null,
  niche text not null,
  years_closing int not null default 0,
  close_rate int not null default 0,             -- percent
  avg_ticket_cents bigint not null default 0,
  ticket_label text not null default '',         -- display label e.g. "$8.5k" or "$6k/mo"
  revenue_closed_label text not null default '', -- e.g. "$2.4M"
  tags text[] not null default '{}',
  bio text not null default '',
  streak_label text not null default '',
  gradient text[] not null default '{#F0416B,#B8236B}',
  is_active boolean not null default true,       -- shown in the deck
  created_at timestamptz not null default now()
);

-- ---------- MATCHES (business ↔ closer) ----------
create table public.matches (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.profiles(id) on delete cascade,
  closer_id uuid not null references public.closers(id) on delete cascade,
  status public.match_status not null default 'new',
  placement_fee_cents int not null default 0,    -- snapshotted from settings at match time
  fee_paid_at timestamptz,
  created_at timestamptz not null default now(),
  unique (business_id, closer_id)
);

-- Snapshot the current placement fee onto each new match.
create or replace function public.snapshot_fee()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  select placement_fee_cents into new.placement_fee_cents from public.app_settings where id = 1;
  return new;
end $$;
create trigger match_fee_snapshot before insert on public.matches
  for each row execute function public.snapshot_fee();

-- ---------- PASSES (left swipes, so the deck doesn't repeat) ----------
create table public.passes (
  business_id uuid not null references public.profiles(id) on delete cascade,
  closer_id uuid not null references public.closers(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (business_id, closer_id)
);

-- ---------- DEALS ----------
create table public.deals (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  amount_cents bigint not null check (amount_cents > 0),
  platform_cut_cents bigint not null default 0,  -- computed by trigger
  note text,
  created_by uuid references public.profiles(id),
  closed_at timestamptz not null default now()
);

-- Compute the platform residual on every deal from current settings.
create or replace function public.compute_deal_cut()
returns trigger language plpgsql security definer set search_path = public as $$
declare pct numeric;
begin
  select residual_pct into pct from public.app_settings where id = 1;
  new.platform_cut_cents := round(new.amount_cents * pct / 100.0);
  return new;
end $$;
create trigger deal_cut before insert on public.deals
  for each row execute function public.compute_deal_cut();

-- ---------- PAYMENTS (Stripe placeholder — ledger of what's owed/paid) ----------
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  deal_id uuid references public.deals(id) on delete set null,
  type public.payment_type not null,
  amount_cents bigint not null,
  status public.payment_status not null default 'pending',
  -- ↓ Stripe placeholder columns: fill these when Stripe goes live
  stripe_payment_intent_id text,
  stripe_invoice_id text,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

-- Auto-create the pending residual payment when a deal is logged.
create or replace function public.deal_payment_row()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.payments (match_id, deal_id, type, amount_cents)
  values (new.match_id, new.id, 'residual', new.platform_cut_cents);
  return new;
end $$;
create trigger deal_payment after insert on public.deals
  for each row execute function public.deal_payment_row();

-- Auto-create the placement-fee payment row when a match hits fee_paid.
create or replace function public.fee_payment_row()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'fee_paid' and old.status is distinct from 'fee_paid'
     and not exists (select 1 from public.payments
                     where match_id = new.id and type = 'placement_fee') then
    new.fee_paid_at := now();
    insert into public.payments (match_id, type, amount_cents, status, paid_at)
    values (new.id, 'placement_fee', new.placement_fee_cents, 'paid', now());
    -- NOTE: status is 'paid' because pre-Stripe, tapping "fee collected"
    -- means money already moved outside the app. When Stripe is live,
    -- create this row as 'pending' and let the webhook flip it to 'paid'.
  end if;
  return new;
end $$;
create trigger fee_payment before update on public.matches
  for each row execute function public.fee_payment_row();

-- ---------- HELPERS ----------
create or replace function public.my_role()
returns public.user_role language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid();
$$;

-- Monthly earnings rollup for the Owner HQ chart.
create or replace view public.monthly_earnings
with (security_invoker = off) as
select
  date_trunc('month', coalesce(paid_at, created_at)) as month,
  sum(amount_cents) filter (where type = 'placement_fee') as fees_cents,
  sum(amount_cents) filter (where type = 'residual') as residual_cents,
  sum(amount_cents) as total_cents
from public.payments
where status in ('paid', 'pending')
group by 1 order by 1;

-- ---------- ROW LEVEL SECURITY ----------
alter table public.profiles enable row level security;
alter table public.app_settings enable row level security;
alter table public.closers enable row level security;
alter table public.matches enable row level security;
alter table public.passes enable row level security;
alter table public.deals enable row level security;
alter table public.payments enable row level security;

-- profiles
create policy "read own profile" on public.profiles for select using (id = auth.uid() or public.my_role() = 'admin');
create policy "update own profile" on public.profiles for update using (id = auth.uid());

-- settings: everyone logged-in can read, only admin can change
create policy "read settings" on public.app_settings for select using (auth.uid() is not null);
create policy "admin updates settings" on public.app_settings for update using (public.my_role() = 'admin');

-- closers: everyone logged-in sees the roster; admin manages it; a closer can edit their own card
create policy "read roster" on public.closers for select using (auth.uid() is not null);
create policy "admin insert closers" on public.closers for insert with check (public.my_role() = 'admin');
create policy "admin or self update closers" on public.closers for update
  using (public.my_role() = 'admin' or profile_id = auth.uid());
create policy "admin delete closers" on public.closers for delete using (public.my_role() = 'admin');

-- matches: the business, the matched closer, and admin
create policy "see own matches" on public.matches for select using (
  business_id = auth.uid()
  or public.my_role() = 'admin'
  or exists (select 1 from public.closers c where c.id = closer_id and c.profile_id = auth.uid())
);
create policy "business creates match" on public.matches for insert with check (business_id = auth.uid());
create policy "parties update match" on public.matches for update using (
  business_id = auth.uid() or public.my_role() = 'admin'
);

-- passes: own only
create policy "own passes" on public.passes for select using (business_id = auth.uid());
create policy "insert own passes" on public.passes for insert with check (business_id = auth.uid());

-- deals: parties to the match + admin
create policy "see own deals" on public.deals for select using (
  public.my_role() = 'admin'
  or exists (select 1 from public.matches m where m.id = match_id and (
       m.business_id = auth.uid()
       or exists (select 1 from public.closers c where c.id = m.closer_id and c.profile_id = auth.uid())))
);
create policy "parties log deals" on public.deals for insert with check (
  public.my_role() = 'admin'
  or exists (select 1 from public.matches m where m.id = match_id and m.status = 'active' and (
       m.business_id = auth.uid()
       or exists (select 1 from public.closers c where c.id = m.closer_id and c.profile_id = auth.uid())))
);

-- payments: admin sees all; business sees payments on their matches
create policy "see payments" on public.payments for select using (
  public.my_role() = 'admin'
  or exists (select 1 from public.matches m where m.id = match_id and m.business_id = auth.uid())
);

-- monthly earnings view is admin-only in practice: revoke from anon
revoke all on public.monthly_earnings from anon;

-- ============================================================
-- ADMIN BOOTSTRAP — RUN THIS ONCE AFTER YOU SIGN UP IN THE APP:
-- (replace the email with the one you signed up with)
--
--   update public.profiles set role = 'admin'
--   where email = 'mrsbarnes718@gmail.com';
-- ============================================================
