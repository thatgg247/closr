import React, { useCallback, useRef, useState } from 'react';
import {
  Modal, StyleSheet, Text, TouchableOpacity, View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { T, fmt } from '../../lib/theme';
import { notify } from '../../lib/notify';
import { Closer, Match } from '../../types';
import { useAuth } from '../../context/AuthContext';
import * as api from '../../services/api';
import SwipeDeck, { SwipeDeckHandle } from '../../components/SwipeDeck';
import { Avatar, Btn, Loading } from '../../components/ui';

export default function DiscoverScreen({ navigation }: any) {
  const { profile } = useAuth();
  const [deck, setDeck] = useState<Closer[] | null>(null);
  const [matched, setMatched] = useState<{ closer: Closer; match: Match } | null>(null);
  const [fee, setFee] = useState(49700);
  const [pct, setPct] = useState(5);
  const deckRef = useRef<SwipeDeckHandle | null>(null);
  const [deckKey, setDeckKey] = useState(0);

  const load = useCallback(async () => {
    if (!profile) return;
    try {
      const [d, s] = await Promise.all([api.getDeck(profile.id), api.getSettings()]);
      setDeck(d);
      setFee(s.placement_fee_cents);
      setPct(Number(s.residual_pct));
      setDeckKey((k) => k + 1);
    } catch (e: any) {
      notify('Could not load the roster', e.message);
      setDeck([]);
    }
  }, [profile]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onSwipe = async (closer: Closer, dir: 1 | -1) => {
    if (!profile) return;
    try {
      if (dir === -1) {
        await api.passCloser(profile.id, closer.id);
      } else {
        const match = await api.createMatch(profile.id, closer.id);
        setMatched({ closer, match });
      }
    } catch (e: any) {
      notify('Hmm', e.message);
    }
  };

  const bookCall = async () => {
    if (!matched) return;
    try {
      await api.setMatchStatus(matched.match.id, 'intro_call');
      setMatched(null);
      navigation.navigate('Matches');
    } catch (e: any) {
      notify('Hmm', e.message);
    }
  };

  const resetDeck = async () => {
    if (!profile) return;
    await api.resetPasses(profile.id);
    load();
  };

  if (deck === null) return <Loading />;

  return (
    <View style={s.wrap}>
      <View style={{ flex: 1, margin: 8, marginBottom: 2 }}>
        {deck.length === 0 ? (
          <View style={s.empty}>
            <Text style={{ fontSize: 44 }}>🔥</Text>
            <Text style={s.emptyH}>You've seen the whole roster</Text>
            <Text style={s.emptyP}>
              Every closer on CLOSR is personally vetted. New closers drop regularly —
              or bring back the ones you passed on.
            </Text>
            <Btn title="Bring back passed closers" onPress={resetDeck} style={{ minWidth: 220 }} />
          </View>
        ) : (
          <SwipeDeck key={deckKey} deck={deck} onSwipe={onSwipe} deckRef={deckRef} />
        )}
      </View>

      {deck.length > 0 && (
        <View style={s.actions}>
          <TouchableOpacity style={[s.act, s.actNope]} onPress={() => deckRef.current?.swipe(-1)}>
            <Text style={[s.actTxt, { color: '#f87171' }]}>✕</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[s.act, s.actLike]} onPress={() => deckRef.current?.swipe(1)}>
            <Text style={[s.actTxt, { fontSize: 30, color: T.onGold }]}>♥</Text>
          </TouchableOpacity>
        </View>
      )}

      <Modal visible={!!matched} transparent animationType="fade">
        <View style={s.overlay}>
          <View style={s.modal}>
            <Text style={s.matchTitle}>It's a Match!</Text>
            <View style={s.avis}>
              <View style={[s.aviWrap, { zIndex: 2 }]}>
                <Avatar initials="YOU" colors={['#4a4a46']} size={72} />
              </View>
              <View style={[s.aviWrap, { marginLeft: -16 }]}>
                {matched && <Avatar initials={matched.closer.initials} colors={matched.closer.gradient} size={72} />}
              </View>
            </View>
            <Text style={s.matchBody}>
              <Text style={{ color: T.ink, fontWeight: '700' }}>{matched?.closer.name}</Text>
              {' '}wants to close for your offer.{'\n'}
              Lock in your closer with a{' '}
              <Text style={{ color: T.ink, fontWeight: '700' }}>{fmt(fee)} placement fee</Text>, then just{' '}
              <Text style={{ color: T.ink, fontWeight: '700' }}>{pct}%</Text> of the revenue they close.
              {'\n'}No salary. No risk.
            </Text>
            <Btn title="Book the intro call" onPress={bookCall} />
            <Btn title="Keep swiping" ghost onPress={() => setMatched(null)} />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: T.shell },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 30 },
  emptyH: { color: T.ink, fontSize: 19, fontWeight: '800' },
  emptyP: { color: T.muted, fontSize: 13, textAlign: 'center', lineHeight: 20 },
  actions: {
    flexDirection: 'row', justifyContent: 'center', gap: 26,
    paddingVertical: 12, paddingBottom: 16,
  },
  act: {
    width: 62, height: 62, borderRadius: 31, alignItems: 'center', justifyContent: 'center',
    backgroundColor: T.card, borderWidth: 1, borderColor: T.line,
  },
  actNope: {},
  actLike: { backgroundColor: T.rose, borderWidth: 0, width: 70, height: 70, borderRadius: 35 },
  actTxt: { fontSize: 24, color: '#fff', fontWeight: '700' },
  overlay: {
    flex: 1, backgroundColor: 'rgba(19,32,51,.5)', alignItems: 'center',
    justifyContent: 'center', padding: 26,
  },
  modal: {
    width: '100%', backgroundColor: T.card, borderWidth: 1, borderColor: T.line,
    borderRadius: 24, padding: 24,
  },
  matchTitle: { fontSize: 30, fontWeight: '900', color: T.rose, textAlign: 'center' },
  avis: { flexDirection: 'row', justifyContent: 'center', marginVertical: 18 },
  aviWrap: { borderWidth: 3, borderColor: T.shell, borderRadius: 42 },
  matchBody: { color: T.ink2, fontSize: 13.5, lineHeight: 21, textAlign: 'center', marginBottom: 6 },
});
