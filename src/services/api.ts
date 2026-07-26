import { supabase } from '../lib/supabase';
import {
  AppSettings, Closer, Deal, Match, MatchStatus, MonthlyEarnings, Profile,
} from '../types';

const throwIf = (error: { message: string } | null) => {
  if (error) throw new Error(error.message);
};

// ---------- settings ----------
export async function getSettings(): Promise<AppSettings> {
  const { data, error } = await supabase
    .from('app_settings')
    .select('placement_fee_cents, residual_pct')
    .eq('id', 1)
    .single();
  throwIf(error);
  return data as AppSettings;
}

export async function updateSettings(s: Partial<AppSettings>): Promise<void> {
  const { error } = await supabase
    .from('app_settings')
    .update({ ...s, updated_at: new Date().toISOString() })
    .eq('id', 1);
  throwIf(error);
}

// ---------- roster / deck ----------
export async function getDeck(businessId: string): Promise<Closer[]> {
  // Roster minus closers already matched or passed by this business.
  const [{ data: closers, error }, { data: matches }, { data: passes }] =
    await Promise.all([
      supabase.from('closers').select('*').eq('is_active', true).order('created_at'),
      supabase.from('matches').select('closer_id').eq('business_id', businessId),
      supabase.from('passes').select('closer_id').eq('business_id', businessId),
    ]);
  throwIf(error);
  const seen = new Set([
    ...(matches ?? []).map((m) => m.closer_id),
    ...(passes ?? []).map((p) => p.closer_id),
  ]);
  return (closers as Closer[]).filter((c) => !seen.has(c.id));
}

export async function getRoster(): Promise<Closer[]> {
  const { data, error } = await supabase.from('closers').select('*').order('created_at');
  throwIf(error);
  return data as Closer[];
}

export async function passCloser(businessId: string, closerId: string): Promise<void> {
  const { error } = await supabase
    .from('passes')
    .upsert({ business_id: businessId, closer_id: closerId });
  throwIf(error);
}

export async function resetPasses(businessId: string): Promise<void> {
  const { error } = await supabase.from('passes').delete().eq('business_id', businessId);
  throwIf(error);
}

// ---------- matches ----------
export async function createMatch(businessId: string, closerId: string): Promise<Match> {
  const { data, error } = await supabase
    .from('matches')
    .insert({ business_id: businessId, closer_id: closerId })
    .select('*, closer:closers(*)')
    .single();
  throwIf(error);
  return data as Match;
}

export async function getMyMatches(businessId: string): Promise<Match[]> {
  const { data, error } = await supabase
    .from('matches')
    .select('*, closer:closers(*)')
    .eq('business_id', businessId)
    .order('created_at', { ascending: false });
  throwIf(error);
  return data as Match[];
}

export async function getCloserMatches(closerRowId: string): Promise<Match[]> {
  const { data, error } = await supabase
    .from('matches')
    .select('*, business:profiles(*)')
    .eq('closer_id', closerRowId)
    .order('created_at', { ascending: false });
  throwIf(error);
  return data as Match[];
}

export async function getAllMatches(): Promise<Match[]> {
  const { data, error } = await supabase
    .from('matches')
    .select('*, closer:closers(*), business:profiles(*)')
    .order('created_at', { ascending: false });
  throwIf(error);
  return data as Match[];
}

export async function setMatchStatus(matchId: string, status: MatchStatus): Promise<void> {
  const { error } = await supabase.from('matches').update({ status }).eq('id', matchId);
  throwIf(error);
}

// ---------- deals ----------
export async function logDeal(
  matchId: string, amountCents: number, createdBy: string, note?: string
): Promise<Deal> {
  const { data, error } = await supabase
    .from('deals')
    .insert({ match_id: matchId, amount_cents: amountCents, created_by: createdBy, note })
    .select('*')
    .single();
  throwIf(error);
  return data as Deal;
}

export async function getDealsForMatches(matchIds: string[]): Promise<Deal[]> {
  if (!matchIds.length) return [];
  const { data, error } = await supabase
    .from('deals')
    .select('*')
    .in('match_id', matchIds)
    .order('closed_at', { ascending: false });
  throwIf(error);
  return data as Deal[];
}

export async function getAllDeals(): Promise<Deal[]> {
  const { data, error } = await supabase
    .from('deals')
    .select('*, match:matches(*, closer:closers(*), business:profiles(*))')
    .order('closed_at', { ascending: false });
  throwIf(error);
  return data as Deal[];
}

// ---------- HQ ----------
export async function getMonthlyEarnings(): Promise<MonthlyEarnings[]> {
  const { data, error } = await supabase
    .from('monthly_earnings')
    .select('*')
    .order('month', { ascending: true })
    .limit(6);
  throwIf(error);
  return data as MonthlyEarnings[];
}

export async function getMyCloserRow(profileId: string): Promise<Closer | null> {
  const { data } = await supabase
    .from('closers')
    .select('*')
    .eq('profile_id', profileId)
    .maybeSingle();
  return (data as Closer) ?? null;
}

export async function getProfile(id: string): Promise<Profile | null> {
  const { data } = await supabase.from('profiles').select('*').eq('id', id).maybeSingle();
  return (data as Profile) ?? null;
}
