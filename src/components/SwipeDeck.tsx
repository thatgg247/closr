import React, { useRef, useState } from 'react';
import {
  Animated, Dimensions, PanResponder, StyleSheet, Text, View,
} from 'react-native';
import { T } from '../lib/theme';
import { Closer } from '../types';
import { Avatar } from './ui';

const { width: W } = Dimensions.get('window');
const THRESHOLD = W * 0.28;

function CardFace({ closer }: { closer: Closer }) {
  return (
    <View style={s.face}>
      <View style={[s.top, { backgroundColor: 'rgba(255,195,0,.07)' }]}>
        <View style={s.badgeRow}>
          <View style={s.pill}><Text style={s.pillTxt}>✦ VETTED BY TYARA</Text></View>
          <View style={s.pill}><Text style={[s.pillTxt, { color: T.ink2 }]}>{closer.streak_label}</Text></View>
        </View>
        <Avatar initials={closer.initials} colors={closer.gradient} size={112} />
      </View>
      <View style={s.body}>
        <View style={s.nameRow}>
          <Text style={s.name}>{closer.name}</Text>
          <Text style={s.yrs}>{closer.years_closing} yrs closing</Text>
        </View>
        <View style={s.niche}><Text style={s.nicheTxt}>{closer.niche.toUpperCase()}</Text></View>
        <View style={s.statRow}>
          <View style={s.stat}><Text style={s.statV}>{closer.close_rate}%</Text><Text style={s.statL}>CLOSE RATE</Text></View>
          <View style={s.stat}><Text style={s.statV}>{closer.ticket_label}</Text><Text style={s.statL}>AVG TICKET</Text></View>
          <View style={s.stat}><Text style={s.statV}>{closer.revenue_closed_label}</Text><Text style={s.statL}>REV CLOSED</Text></View>
        </View>
        <View style={s.tagRow}>
          {closer.tags.map((t) => (
            <View key={t} style={s.tag}><Text style={s.tagTxt}>{t}</Text></View>
          ))}
        </View>
        <Text style={s.bio} numberOfLines={3}>{closer.bio}</Text>
      </View>
    </View>
  );
}

export interface SwipeDeckHandle { swipe: (dir: 1 | -1) => void; }

export default function SwipeDeck({
  deck, onSwipe, deckRef,
}: {
  deck: Closer[];
  onSwipe: (closer: Closer, dir: 1 | -1) => void;
  deckRef?: React.MutableRefObject<SwipeDeckHandle | null>;
}) {
  const [idx, setIdx] = useState(0);
  const pan = useRef(new Animated.ValueXY()).current;

  // Refs so the PanResponder (created once) always sees fresh props/state.
  const idxRef = useRef(idx);
  idxRef.current = idx;
  const deckPropRef = useRef(deck);
  deckPropRef.current = deck;
  const onSwipeRef = useRef(onSwipe);
  onSwipeRef.current = onSwipe;

  const current = deck[idx];
  const next = deck[idx + 1];

  const finish = (dir: 1 | -1, closer: Closer) => {
    Animated.timing(pan, {
      toValue: { x: dir * W * 1.4, y: -40 },
      duration: 260,
      useNativeDriver: true,
    }).start(() => {
      pan.setValue({ x: 0, y: 0 });
      setIdx((i) => i + 1);
      onSwipeRef.current(closer, dir);
    });
  };
  const finishRef = useRef(finish);
  finishRef.current = finish;

  if (deckRef) {
    deckRef.current = {
      swipe: (dir) => { if (current) finish(dir, current); },
    };
  }

  const responder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 6,
      onPanResponderMove: Animated.event([null, { dx: pan.x, dy: pan.y }], { useNativeDriver: false }),
      onPanResponderRelease: (_e, g) => {
        const c = deckPropRef.current[idxRef.current];
        if (!c) return;
        if (g.dx > THRESHOLD) finishRef.current(1, c);
        else if (g.dx < -THRESHOLD) finishRef.current(-1, c);
        else Animated.spring(pan, { toValue: { x: 0, y: 0 }, useNativeDriver: true }).start();
      },
    })
  ).current;

  if (!current) return null;

  const rotate = pan.x.interpolate({ inputRange: [-W, 0, W], outputRange: ['-16deg', '0deg', '16deg'] });
  const likeOp = pan.x.interpolate({ inputRange: [0, THRESHOLD], outputRange: [0, 1], extrapolate: 'clamp' });
  const nopeOp = pan.x.interpolate({ inputRange: [-THRESHOLD, 0], outputRange: [1, 0], extrapolate: 'clamp' });

  return (
    <View style={{ flex: 1 }}>
      {next && (
        <View style={[s.cardWrap, { transform: [{ scale: 0.95 }, { translateY: 14 }], opacity: 0.6 }]}>
          <CardFace closer={next} />
        </View>
      )}
      <Animated.View
        {...responder.panHandlers}
        style={[s.cardWrap, { transform: [{ translateX: pan.x }, { translateY: pan.y }, { rotate }] }]}
      >
        <CardFace closer={current} />
        <Animated.View style={[s.stamp, s.stampLike, { opacity: likeOp }]}>
          <Text style={[s.stampTxt, { color: '#4ade80' }]}>CLOSE</Text>
        </Animated.View>
        <Animated.View style={[s.stamp, s.stampNope, { opacity: nopeOp }]}>
          <Text style={[s.stampTxt, { color: '#f87171' }]}>PASS</Text>
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const s = StyleSheet.create({
  cardWrap: { position: 'absolute', top: 0, left: 4, right: 4, bottom: 8 },
  face: {
    flex: 1, borderRadius: 22, overflow: 'hidden',
    backgroundColor: T.card, borderWidth: 1, borderColor: T.line,
  },
  top: { flex: 0.9, alignItems: 'center', justifyContent: 'center' },
  badgeRow: {
    position: 'absolute', top: 14, left: 14, right: 14,
    flexDirection: 'row', justifyContent: 'space-between',
  },
  pill: {
    backgroundColor: 'rgba(0,0,0,.45)', borderWidth: 1, borderColor: 'rgba(255,255,255,.18)',
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999,
  },
  pillTxt: { fontSize: 10.5, fontWeight: '700', color: '#ffe27a', letterSpacing: 0.5 },
  body: { flex: 1.1, padding: 16, gap: 9 },
  nameRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' },
  name: { color: T.ink, fontSize: 22, fontWeight: '800' },
  yrs: { color: T.ink2, fontSize: 14 },
  niche: {
    alignSelf: 'flex-start', backgroundColor: T.rose,
    paddingHorizontal: 11, paddingVertical: 4, borderRadius: 999,
  },
  nicheTxt: { color: T.onGold, fontSize: 10.5, fontWeight: '700', letterSpacing: 0.6 },
  statRow: { flexDirection: 'row', gap: 8 },
  stat: {
    flex: 1, backgroundColor: 'rgba(255,255,255,.05)', borderWidth: 1, borderColor: T.line,
    borderRadius: 12, paddingVertical: 8, alignItems: 'center',
  },
  statV: { color: T.ink, fontSize: 15, fontWeight: '800' },
  statL: { color: T.muted, fontSize: 8.5, letterSpacing: 0.6, marginTop: 2 },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tag: {
    borderWidth: 1, borderColor: T.line, backgroundColor: T.card2,
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999,
  },
  tagTxt: { color: T.ink2, fontSize: 10.5 },
  bio: { color: T.ink2, fontSize: 12.5, lineHeight: 19, fontStyle: 'italic' },
  stamp: {
    position: 'absolute', top: 26, borderWidth: 4, borderRadius: 10,
    paddingHorizontal: 16, paddingVertical: 4,
  },
  stampLike: { left: 18, borderColor: '#4ade80', transform: [{ rotate: '-14deg' }] },
  stampNope: { right: 18, borderColor: '#f87171', transform: [{ rotate: '14deg' }] },
  stampTxt: { fontSize: 26, fontWeight: '900', letterSpacing: 3 },
});
