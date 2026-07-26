import React, { useCallback, useState } from 'react';
import {
  ScrollView, StyleSheet, Text, TouchableOpacity, View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { T, fmt, fmtK } from '../../lib/theme';
import { notify } from '../../lib/notify';
import { projectUrl } from '../../lib/supabase';
import { AppSettings, Closer, Deal, Integration, Match, MonthlyEarnings } from '../../types';
import { useAuth } from '../../context/AuthContext';
import * as api from '../../services/api';
import { Avatar, Btn, Card, Input, Loading, StatusChip, STATUS_LABEL } from '../../components/ui';

const CHART_H = 110;

export default function HQScreen() {
  const { signOut } = useAuth();
  const [months, setMonths] = useState<MonthlyEarnings[] | null>(null);
  const [matches, setMatches] = useState<Match[]>([]);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [roster, setRoster] = useState<Closer[]>([]);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [feeIn, setFeeIn] = useState('');
  const [pctIn, setPctIn] = useState('');
  const [showTable, setShowTable] = useState(false);

  const load = useCallback(async () => {
    try {
      const [m, ms, ds, r, st, ints] = await Promise.all([
        api.getMonthlyEarnings(), api.getAllMatches(), api.getAllDeals(),
        api.getRoster(), api.getSettings(), api.getIntegrations(),
      ]);
      setMonths(m); setMatches(ms); setDeals(ds); setRoster(r); setSettings(st);
      setIntegrations(ints);
      setFeeIn(String(Math.round(st.placement_fee_cents / 100)));
      setPctIn(String(Number(st.residual_pct)));
    } catch (e: any) { notify('Could not load HQ', e.message); setMonths([]); }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (months === null || !settings) return <Loading />;

  const feesTotal = months.reduce((s2, m) => s2 + (m.fees_cents ?? 0), 0);
  const resTotal = months.reduce((s2, m) => s2 + (m.residual_cents ?? 0), 0);
  const all = feesTotal + resTotal;
  const maxMonth = Math.max(...months.map((m) => m.total_cents ?? 0), 1);
  const activeN = matches.filter((m) => m.status === 'active').length;

  const closerVolume = (c: Closer) =>
    deals.filter((d) => d.match?.closer_id === c.id).reduce((s2, d) => s2 + d.amount_cents, 0);

  const saveSettings = async () => {
    try {
      await api.updateSettings({
        placement_fee_cents: Math.max(0, Math.round(parseFloat(feeIn || '0') * 100)),
        residual_pct: Math.min(100, Math.max(0, parseFloat(pctIn || '0'))),
      });
      notify('Saved', 'New terms apply to new matches and new deals.');
      load();
    } catch (e: any) { notify('Hmm', e.message); }
  };

  const monthLabel = (iso: string) =>
    new Date(iso).toLocaleDateString('en-US', { month: 'short' });

  return (
    <ScrollView style={s.wrap} contentContainerStyle={{ padding: 16 }}>
      <Text style={s.h}>👑 Owner HQ</Text>
      <Text style={s.sub}>Your back end. Placement fees + residuals on every deal your closers close.</Text>

      <Card style={s.hero}>
        <Text style={s.tLabel}>TOTAL BACK-END EARNED</Text>
        <Text style={s.heroVal}>{fmt(all)}</Text>
        <Text style={s.tSub}>placement fees + {Number(settings.residual_pct)}% residuals</Text>
      </Card>

      <View style={s.grid}>
        <Card style={s.tile}>
          <Text style={s.tLabel}><Text style={{ color: T.chart1 }}>●</Text> PLACEMENT FEES</Text>
          <Text style={s.tVal}>{fmt(feesTotal)}</Text>
          <Text style={s.tSub}>{fmt(settings.placement_fee_cents)} per match</Text>
        </Card>
        <Card style={s.tile}>
          <Text style={s.tLabel}><Text style={{ color: T.teal }}>●</Text> DEAL RESIDUALS</Text>
          <Text style={s.tVal}>{fmt(resTotal)}</Text>
          <Text style={s.tSub}>{Number(settings.residual_pct)}% of every deal</Text>
        </Card>
        <Card style={s.tile}>
          <Text style={s.tLabel}>CLOSERS ON ROSTER</Text>
          <Text style={s.tVal}>{roster.length}</Text>
          <Text style={s.tSub}>{activeN} active on offers</Text>
        </Card>
        <Card style={s.tile}>
          <Text style={s.tLabel}>MATCHES MADE</Text>
          <Text style={s.tVal}>{matches.length}</Text>
          <Text style={s.tSub}>{deals.length} deals logged</Text>
        </Card>
      </View>

      <Card>
        <View style={s.panelHead}>
          <Text style={s.panelTitle}>Earnings by month</Text>
          <TouchableOpacity style={s.tblBtn} onPress={() => setShowTable(!showTable)}>
            <Text style={s.tblBtnTxt}>{showTable ? '📊 Chart' : '⊞ Table'}</Text>
          </TouchableOpacity>
        </View>
        <View style={s.legend}>
          <Text style={s.legendItem}><Text style={{ color: T.chart1 }}>■</Text> Placement fees</Text>
          <Text style={s.legendItem}><Text style={{ color: T.teal }}>■</Text> Deal residuals</Text>
        </View>

        {months.length === 0 && <Text style={s.tSub}>No earnings yet — they'll chart here as fees and deals land.</Text>}

        {!showTable ? (
          <View style={s.chart}>
            {months.map((m) => {
              const hF = Math.round(((m.fees_cents ?? 0) / maxMonth) * CHART_H);
              const hR = Math.round(((m.residual_cents ?? 0) / maxMonth) * CHART_H);
              return (
                <TouchableOpacity
                  key={m.month}
                  style={s.barCol}
                  onPress={() =>
                    notify(
                      monthLabel(m.month),
                      `Placement fees: ${fmt(m.fees_cents ?? 0)}\nResiduals: ${fmt(m.residual_cents ?? 0)}\nTotal: ${fmt(m.total_cents ?? 0)}`
                    )
                  }
                >
                  <View style={s.barStack}>
                    <View style={[s.segRes, { height: Math.max(hR, m.residual_cents ? 2 : 0) }]} />
                    <View style={{ height: 2 }} />
                    <View style={[s.segFees, { height: Math.max(hF, m.fees_cents ? 2 : 0) }]} />
                  </View>
                  <Text style={s.mLbl}>{monthLabel(m.month)}</Text>
                  <Text style={s.vLbl}>{fmtK(m.total_cents ?? 0)}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        ) : (
          <View>
            {months.map((m) => (
              <View key={m.month} style={s.tblRow}>
                <Text style={[s.tblCell, { flex: 1, textAlign: 'left' }]}>{monthLabel(m.month)}</Text>
                <Text style={s.tblCell}>{fmt(m.fees_cents ?? 0)}</Text>
                <Text style={s.tblCell}>{fmt(m.residual_cents ?? 0)}</Text>
                <Text style={[s.tblCell, { fontWeight: '800' }]}>{fmt(m.total_cents ?? 0)}</Text>
              </View>
            ))}
          </View>
        )}
      </Card>

      <Card>
        <Text style={s.panelTitle}>Roster performance</Text>
        {roster
          .slice()
          .sort((a, b) => closerVolume(b) - closerVolume(a))
          .map((c) => (
            <View key={c.id} style={s.rosterRow}>
              <Avatar initials={c.initials} colors={c.gradient} size={38} />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={s.rosterName}>{c.name}</Text>
                <Text style={s.tSub}>{c.niche}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={s.rosterName}>{fmtK(closerVolume(c))}</Text>
                <Text style={s.tSub}>volume via CLOSR</Text>
              </View>
            </View>
          ))}
      </Card>

      <Card>
        <Text style={s.panelTitle}>Pipeline</Text>
        {matches.length === 0 && <Text style={s.tSub}>No matches yet.</Text>}
        {matches.map((m) => (
          <View key={m.id} style={s.rosterRow}>
            <View style={{ flex: 1 }}>
              <Text style={s.rosterName}>
                {(m.business?.company_name || m.business?.full_name || 'Business')} ↔ {m.closer?.name}
              </Text>
              <Text style={s.tSub}>{STATUS_LABEL[m.status]}</Text>
            </View>
            <StatusChip status={m.status} />
          </View>
        ))}
      </Card>

      <Card>
        <Text style={s.panelTitle}>CRM connections — GHL, Salesforce, HubSpot & more</Text>
        <Text style={[s.tSub, { marginBottom: 8 }]}>
          One link per active business↔closer pairing. Any CRM (or Zapier/Make) that
          can send a webhook posts to it, and closed sales log deals here automatically.
          Per-CRM walkthroughs: docs/CRM_CONNECTIONS.md.
        </Text>
        {matches.filter((m) => m.status === 'active').length === 0 && (
          <Text style={s.tSub}>No active matches yet — links appear here once a closer is activated.</Text>
        )}
        {matches.filter((m) => m.status === 'active').map((m) => {
          const integ = integrations.find((i) => i.match_id === m.id);
          const label = `${m.business?.company_name || m.business?.full_name || 'Business'} ↔ ${m.closer?.name}`;
          const daysSilent = integ?.last_event_at
            ? Math.floor((Date.now() - new Date(integ.last_event_at).getTime()) / 86400000)
            : null;
          const silent = integ && (daysSilent === null || daysSilent >= 7);
          return (
            <View key={m.id} style={{ paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: T.line }}>
              <Text style={s.rosterName}>{label}</Text>
              {integ ? (
                <>
                  <Text style={{ color: silent ? '#f87171' : T.good, fontSize: 11, marginTop: 3, fontWeight: '700' }}>
                    {daysSilent === null
                      ? '⚠️ No activity yet — CRM has never reported on this link'
                      : silent
                        ? `🚨 Silent for ${daysSilent} days — check that the client's CRM workflow is still on`
                        : `✓ Reporting — last event ${daysSilent === 0 ? 'today' : daysSilent + 'd ago'}`}
                  </Text>
                  <Text selectable style={{ color: T.roseSoft, fontSize: 11, marginTop: 4 }}>
                    {projectUrl}/functions/v1/ghl-webhook?token={integ.token}
                  </Text>
                </>
              ) : (
                <Btn
                  title="Generate webhook link"
                  ghost
                  onPress={async () => {
                    try { await api.createIntegration(m.business_id, m.id); load(); }
                    catch (e: any) { notify('Hmm', e.message); }
                  }}
                />
              )}
            </View>
          );
        })}
      </Card>

      <Card>
        <Text style={s.panelTitle}>Commission settings</Text>
        <Text style={s.tSub}>Placement fee per match ($)</Text>
        <Input keyboardType="numeric" value={feeIn} onChangeText={setFeeIn} />
        <Text style={[s.tSub, { marginTop: 10 }]}>Residual % per deal</Text>
        <Input keyboardType="numeric" value={pctIn} onChangeText={setPctIn} />
        <Btn title="Save terms" onPress={saveSettings} />
      </Card>

      <Btn title="Sign out" ghost onPress={signOut} />
      <View style={{ height: 30 }} />
    </ScrollView>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: T.shell },
  h: { color: T.ink, fontSize: 19, fontWeight: '800', marginBottom: 4 },
  sub: { color: T.muted, fontSize: 12.5, lineHeight: 19, marginBottom: 14 },
  hero: { backgroundColor: 'rgba(31,111,235,.07)', borderColor: 'rgba(31,111,235,.3)' },
  heroVal: { color: T.roseSoft, fontSize: 34, fontWeight: '800', marginVertical: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 10 },
  tile: { width: '48%', flexGrow: 1, marginBottom: 0 },
  tLabel: { color: T.muted, fontSize: 10, letterSpacing: 0.8 },
  tVal: { color: T.ink, fontSize: 22, fontWeight: '800', marginTop: 5 },
  tSub: { color: T.muted, fontSize: 11, marginTop: 3 },
  panelHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  panelTitle: { color: T.ink, fontSize: 14, fontWeight: '700', marginBottom: 8 },
  tblBtn: { backgroundColor: T.card2, borderWidth: 1, borderColor: T.line, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5 },
  tblBtnTxt: { color: T.ink2, fontSize: 11 },
  legend: { flexDirection: 'row', gap: 14, marginBottom: 12 },
  legendItem: { color: T.ink2, fontSize: 11 },
  chart: { flexDirection: 'row', alignItems: 'flex-end', gap: 10, minHeight: CHART_H + 40, paddingTop: 6 },
  barCol: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  barStack: { width: '100%', maxWidth: 34, justifyContent: 'flex-end' },
  segFees: { backgroundColor: T.chart1, borderRadius: 4 },
  segRes: { backgroundColor: T.teal, borderRadius: 4 },
  mLbl: { color: T.muted, fontSize: 10, marginTop: 6 },
  vLbl: { color: T.ink2, fontSize: 9.5, fontWeight: '700', marginTop: 2 },
  tblRow: { flexDirection: 'row', paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: T.line },
  tblCell: { color: T.ink2, fontSize: 12, flex: 1, textAlign: 'right' },
  rosterRow: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: 9,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: T.line,
  },
  rosterName: { color: T.ink, fontSize: 13.5, fontWeight: '700' },
});
