export type UserRole = 'admin' | 'business' | 'closer';
export type MatchStatus = 'new' | 'intro_call' | 'fee_paid' | 'active' | 'ended';

export interface Profile {
  id: string;
  role: UserRole;
  full_name: string;
  company_name: string | null;
  email: string;
}

export interface Closer {
  id: string;
  profile_id: string | null;
  name: string;
  initials: string;
  niche: string;
  years_closing: number;
  close_rate: number;
  avg_ticket_cents: number;
  ticket_label: string;
  revenue_closed_label: string;
  tags: string[];
  bio: string;
  streak_label: string;
  gradient: string[];
  is_active: boolean;
}

export interface Match {
  id: string;
  business_id: string;
  closer_id: string;
  status: MatchStatus;
  placement_fee_cents: number;
  fee_paid_at: string | null;
  created_at: string;
  closer?: Closer;
  business?: Profile;
}

export interface Deal {
  id: string;
  match_id: string;
  amount_cents: number;
  platform_cut_cents: number;
  note: string | null;
  closed_at: string;
  match?: Match;
}

export interface AppSettings {
  placement_fee_cents: number;
  residual_pct: number;
}

export interface MonthlyEarnings {
  month: string;
  fees_cents: number | null;
  residual_cents: number | null;
  total_cents: number | null;
}
