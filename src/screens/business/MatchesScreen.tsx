import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { T, fmt } from '../../lib/theme';
import { notify } from '../../lib/notify';
import { Match } from '../../types';
import { useAuth } from '../../context/AuthContext';
import * as api from '../../services/api';
import { collectPlacementFee } from '../../services/payments';
import { Avatar, Btn, Card, EmptyMsg, Loading, StatusChip } from '../../components/ui';

export default function MatchesScreen({ navigation }: any) {
  const { profile } = useAuth();
  const [matches, setMatches] = useState<Match[] | null>(null);

  const load = useCallback(async () => {
    if (!profile) return;
    try { setMatches(await api.getMyMatches(profile.id)); }
    catch (e: any) { notify('Could not load matches', e.message); setMatches([]); }
  }, [profile]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const advance = async (m: Match) => {
    try {
      if (m.status === 'new') {
        await api.setMatchStatus(m.id, 'intro_call');
      } else if (m.status === 'intro_call') {
        // STRIPE PLACEHOLDER: today this records the fee as collected outside
        // the app; later it becomes an in-app card payment.
        await collectPlacementFee(m.id);
      } else if (m.status === 'fee_paid') {
        await api.setMatchStatus(m.id, 'active');
      }
      load();
    } catch (e: any) { notify('Hmm', e.message); }
  };

  if (matches === null) return <Loading />;

  return (
    <ScrollView style={s.wrap} contentContainerStyle={{ padding: 16 }}>
      <Text style={s.h}>Your Matches</Text>
      <Text style={s.sub}>Book the intro call, lock in the placement fee, and your closer gets to work.</Text>
      {matches.length === 0 && (
        <EmptyMsg text={'No matches yet.\nHead to Discover and swipe right on a closer 🔥'} />
      )}
      {matches.map((m) => (
        <Card key={m.id}>
          <View style={s.row}>
            <Avatar initials={m.closer?.initials ?? '?'} colors={m.closer?.gradient ?? []} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={s.name}>{m.closer?.name}</Text>
              <Text style={s.meta}>{m.closer?.niche} · {m.closer?.close_rate}% close rate</Text>
            </View>
            <StatusChip status={m.status} />
          </View>
          {m.status === 'new' && <Btn title="Book intro call" onPress={() => advance(m)} />}
          {m.status === 'intro_call' && (
            <Btn title={`Placement fee collected — ${fmt(m.placement_fee_cents)}`} onPress={() => advance(m)} />
          )}
          {m.status === 'fee_paid' && <Btn title="Activate closer" onPress={() => advance(m)} />}
          {m.status === 'active' && (
            <Btn title="Log a deal →" ghost onPress={() => navigation.navigate('Deals')} />
          )}
        </Card>
      ))}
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
});
