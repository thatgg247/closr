import React, { useCallback, useState } from 'react';
import {
  Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { T, fmt } from '../../lib/theme';
import { notify } from '../../lib/notify';
import { Deal, Match } from '../../types';
import { useAuth } from '../../context/AuthContext';
import * as api from '../../services/api';
import { Avatar, Btn, Card, EmptyMsg, Input, Loading } from '../../components/ui';

export default function DealsScreen() {
  const { profile } = useAuth();
  const [active, setActive] = useState<Match[] | null>(null);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [pct, setPct] = useState(5);
  const [logFor, setLogFor] = useState<Match | null>(null);
  const [customAmt, setCustomAmt] = useState('');

  const load = useCallback(async () => {
    if (!profile) return;
    try {
      const [ms, st] = await Promise.all([api.getMyMatches(profile.id), api.getSettings()]);
      const act = ms.filter((m) => m.status === 'active');
      setActive(act);
      setPct(Number(st.residual_pct));
      setDeals(await api.getDealsForMatches(ms.map((m) => m.id)));
    } catch (e: any) { notify('Could not load deals', e.message); setActive([]); }
  }, [profile]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const log = async (amountCents: number) => {
    if (!logFor || !profile) return;
    if (!(amountCents > 0)) { notify('Enter a valid deal amount'); return; }
    try {
      await api.logDeal(logFor.id, amountCents, profile.id);
      setLogFor(null); setCustomAmt('');
      load();
    } catch (e: any) { notify('Hmm', e.message); }
  };

  if (active === null) return <Loading />;

  const closerFor = (d: Deal) => active?.find((m) => m.id === d.match_id)?.closer;

  return (
    <ScrollView style={s.wrap} contentContainerStyle={{ padding: 16 }}>
      <Text style={s.h}>Deals</Text>
      <Text style={s.sub}>Log every sale your closer lands. The platform cut ({pct}%) is calculated automatically.</Text>

      {active.length === 0 && (
        <EmptyMsg text={'No active closers yet.\nMatch with a closer, get the placement fee handled, and activate them — then log deals here.'} />
      )}

      {active.map((m) => {
        const rev = deals.filter((d) => d.match_id === m.id).reduce((sum, d) => sum + d.amount_cents, 0);
        return (
          <Card key={m.id}>
            <View style={s.row}>
              <Avatar initials={m.closer?.initials ?? '?'} colors={m.closer?.gradient ?? []} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={s.name}>{m.closer?.name}</Text>
                <Text style={s.meta}>{m.closer?.niche} · {fmt(rev)} closed for you</Text>
              </View>
            </View>
            <Btn title="＋ Log closed deal" onPress={() => setLogFor(m)} />
          </Card>
        );
      })}

      {deals.length > 0 && (
        <Card>
          <Text style={[s.name, { marginBottom: 6 }]}>Deal log</Text>
          {deals.map((d) => (
            <View key={d.id} style={s.dealRow}>
              <View style={{ flex: 1 }}>
                <Text style={s.dealTitle}>
                  {closerFor(d)?.name.split(' ')[0] ?? 'Closer'} closed {fmt(d.amount_cents)}
                </Text>
                <Text style={s.meta}>{new Date(d.closed_at).toLocaleDateString()}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={s.name}>{fmt(d.amount_cents)}</Text>
                <Text style={s.cut}>platform cut: {fmt(d.platform_cut_cents)}</Text>
              </View>
            </View>
          ))}
        </Card>
      )}

      <Modal visible={!!logFor} transparent animationType="fade">
        <View style={s.overlay}>
          <View style={s.modal}>
            <Text style={s.mTitle}>{logFor?.closer?.name.split(' ')[0]} closed a deal 🎉</Text>
            <Text style={s.mSub}>Enter the deal size — the {pct}% platform cut is recorded automatically.</Text>
            <View style={s.amtGrid}>
              {logFor?.closer &&
                [1, 1.5, 2, 0.5].map((mult) => {
                  const amt = Math.round(logFor.closer!.avg_ticket_cents * mult);
                  return (
                    <TouchableOpacity key={mult} style={s.amtBtn} onPress={() => log(amt)}>
                      <Text style={s.amtTxt}>{fmt(amt)}</Text>
                    </TouchableOpacity>
                  );
                })}
            </View>
            <Input
              placeholder="Custom amount ($)" keyboardType="numeric"
              value={customAmt} onChangeText={setCustomAmt}
            />
            <Btn title="Log deal" onPress={() => log(Math.round(parseFloat(customAmt || '0') * 100))} />
            <Btn title="Cancel" ghost onPress={() => setLogFor(null)} />
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: T.shell },
  h: { color: T.ink, fontSize: 19, fontWeight: '800', marginBottom: 4 },
  sub: { color: T.muted, fontSize: 12.5, lineHeight: 19, marginBottom: 14 },
  row: { flexDirection: 'row', alignItems: 'center' },
  name: { color: T.ink, fontSize: 15, fontWeight: '700' },
  meta: { color: T.muted, fontSize: 11.5, marginTop: 2 },
  dealRow: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: T.line,
  },
  dealTitle: { color: T.ink, fontSize: 13.5, fontWeight: '700' },
  cut: { color: T.teal, fontSize: 11, fontWeight: '700', marginTop: 2 },
  overlay: { flex: 1, backgroundColor: 'rgba(8,8,8,.82)', alignItems: 'center', justifyContent: 'center', padding: 26 },
  modal: { width: '100%', backgroundColor: T.card, borderWidth: 1, borderColor: T.line, borderRadius: 24, padding: 22 },
  mTitle: { color: T.ink, fontSize: 17, fontWeight: '800', textAlign: 'center' },
  mSub: { color: T.muted, fontSize: 12.5, textAlign: 'center', marginTop: 6, marginBottom: 14, lineHeight: 18 },
  amtGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  amtBtn: {
    width: '48%', backgroundColor: T.card2, borderWidth: 1, borderColor: T.line,
    borderRadius: 12, paddingVertical: 13, alignItems: 'center', flexGrow: 1,
  },
  amtTxt: { color: T.ink, fontWeight: '700', fontSize: 14 },
});
