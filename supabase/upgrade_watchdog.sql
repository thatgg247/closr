-- ============================================================
-- CLOSR WATCHDOG — heartbeat tracking on CRM connections
-- Run once in Supabase SQL Editor, after upgrade_crm.sql.
-- ============================================================

-- When each connection last reported anything (lead, stage change, sale).
alter table public.integrations
  add column if not exists last_event_at timestamptz;

-- Extra tamper-proofing: businesses cannot delete leads that turned into
-- deals (the deal + payment ledger is already delete-proof; this keeps the
-- lead trail intact too).
create or replace function public.protect_won_leads()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if old.deal_id is not null and public.my_role() is distinct from 'admin' then
    raise exception 'Closed-won leads are part of the commission record and cannot be deleted.';
  end if;
  return old;
end $$;

drop trigger if exists protect_won_leads_trigger on public.leads;
create trigger protect_won_leads_trigger before delete on public.leads
  for each row execute function public.protect_won_leads();
