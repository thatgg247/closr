import React, { useCallback, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { T, fmt } from '../../lib/theme';
import { notify } from '../../lib/notify';
import { Closer, Deal, Lead, Match } from '../../types';
import { useAuth } from '../../context/AuthContext';
import * as api from '../../services/api';
import { LeadCard } from '../../components/leads';
import { Avatar, Btn, Card, EmptyMsg, Loading, StatusChip } from '../../components/ui';

export default function CloserHomeScreen() {
  const { profile, signOut } = useAuth();
  const [me, setMe] = useState<Closer | null | undefined>(undefined);
  const [matches, setMatches] = useState<Match[]>([]);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);

  const load = useCallback(async () => {
    if (!profile) return;
    try {
      const row = await api.getMyCloserRow(profile.id);
      setMe(row);
      if (row) {
        const ms = await api.getCloserMatches(row.id);
        setMatches(ms);
        const ids = ms.map((m) => m.id);
        const [ds, ls] = await Promise.all([
          api.getDealsForMatches(ids), api.getLeadsByMatches(ids),
        ]);
        setDeals(ds); setLeads(ls);
      }
    } catch (e: any) { notify('Could not load your data', e.message); setMe(null); }
  }, [profile]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const logDeal = async (m: Match) => {
    if (!me || !profile) return;
    Alert.prompt?.(
      'Log a closed deal',
      'Deal amount in dollars',
      async (txt) => {
        const amt = Math.round(parseFloat(txt || '0') * 100);
        if (!(amt > 0)) return;
        try { await api.logDeal(m.id, amt, profile.id); load(); }
        catch (e: any) { notify('Hmm', e.message); }
      },
      'plain-text', '', 'numeric'
    ) ??
      notify('Log deals from the business account', 'On Android this build logs deals from the business side. (Alert.prompt is iOS-only — a custom input modal ships in the next iteration.)');
  };

  if (me === undefined) return <Loading />;

  const totalClosed = deals.reduce((s2, d) => s2 + d.amount_cents, 0);

  return (
    <ScrollView style={s.wrap} contentContainerStyle={{ padding: 16 }}>
      <Text style={s.h}>Closer Portal</Text>
      {!me ? (
        <>
          <EmptyMsg text={'Your login isn’t linked to a roster card yet.\nAsk Tyara to link your profile to your closer card — then your matches and deals show up here.'} />
          <Btn title="Sign out" ghost onPress={signOut} />
        </>
      ) : (
        <>
          <Card>
            <View style={s.row}>
              <Avatar initials={me.initials} colors={me.gradient} size={58} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={s.name}>{me.name}</Text>
                <Text style={s.meta}>{me.niche} · {me.close_rate}% close rate</Text>
              </View>
            </View>
            <View style={s.statRow}>
              <View style={s.stat}><Text style={s.statV}>{matches.length}</Text><Text style={s.statL}>MATCHES</Text></View>
              <View style={s.stat}><Text style={s.statV}>{deals.length}</Text><Text style={s.statL}>DEALS</Text></View>
              <View style={s.stat}><Text style={s.statV}>{fmt(totalClosed)}</Text><Text style={s.statL}>CLOSED</Text></View>
            </View>
          </Card>

          {leads.filter((l) => l.status !== 'closed_won' && l.status !== 'closed_lost').length > 0 && (
            <>
              <Text style={s.section}>Your leads — go close 'em</Text>
              {leads
                .filter((l) => l.status !== 'closed_won' && l.status !== 'closed_lost')
                .map((l) => (
                  <LeadCard key={l.id} lead={l} defaultAmountCents={l.amount_cents} onChanged={load} />
                ))}
            </>
          )}

          <Text style={s.section}>Your clients</Text>
          {matches.length === 0 && <EmptyMsg text="No matches yet — you're on the deck. Businesses are swiping. 💅" />}
          {matches.map((m) => (
            <Card key={m.id}>
              <View style={s.row}>
                <View style={{ flex: 1 }}>
                  <Text style={s.name}>{m.business?.company_name || m.business?.full_name || 'Business'}</Text>
                  <Text style={s.meta}>matched {new Date(m.created_at).toLocaleDateString()}</Text>
                </View>
                <StatusChip status={m.status} />
              </View>
              {m.status === 'active' && <Btn title="＋ Log closed deal" onPress={() => logDeal(m)} />}
            </Card>
          ))}
          <Btn title="Sign out" ghost onPress={signOut} />
        </>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: T.shell },
  h: { color: T.ink, fontSize: 19, fontWeight: '800', marginBottom: 12 },
  section: { color: T.muted, fontSize: 11, letterSpacing: 0.8, textTransform: 'uppercase', marginVertical: 10 },
  row: { flexDirection: 'row', alignItems: 'center' },
  name: { color: T.ink, fontSize: 15, fontWeight: '700' },
  meta: { color: T.muted, fontSize: 11.5, marginTop: 2 },
  statRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  stat: {
    flex: 1, backgroundColor: '#f4f7fd', borderWidth: 1, borderColor: T.line,
    borderRadius: 12, paddingVertical: 9, alignItems: 'center',
  },
  statV: { color: T.ink, fontSize: 14, fontWeight: '800' },
  statL: { color: T.muted, fontSize: 8.5, letterSpacing: 0.6, marginTop: 2 },
});
