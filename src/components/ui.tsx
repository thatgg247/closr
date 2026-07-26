import React from 'react';
import {
  ActivityIndicator, StyleSheet, Text, TextInput, TextInputProps,
  TouchableOpacity, View, ViewStyle,
} from 'react-native';
import { T } from '../lib/theme';
import { MatchStatus } from '../types';

export const STATUS_LABEL: Record<MatchStatus, string> = {
  new: 'New match',
  intro_call: 'Intro call booked',
  fee_paid: 'Fee paid',
  active: 'Active',
  ended: 'Ended',
};

const STATUS_COLOR: Record<MatchStatus, { bg: string; fg: string }> = {
  new: { bg: 'rgba(255,195,0,.14)', fg: T.roseSoft },
  intro_call: { bg: 'rgba(217,161,59,.15)', fg: T.warn },
  fee_paid: { bg: 'rgba(31,160,142,.18)', fg: '#4ecdc4' },
  active: { bg: 'rgba(63,174,114,.18)', fg: '#6ee7a0' },
  ended: { bg: 'rgba(132,125,114,.18)', fg: T.muted },
};

export function StatusChip({ status }: { status: MatchStatus }) {
  const c = STATUS_COLOR[status];
  return (
    <View style={[s.chip, { backgroundColor: c.bg }]}>
      <Text style={[s.chipTxt, { color: c.fg }]}>{STATUS_LABEL[status].toUpperCase()}</Text>
    </View>
  );
}

export function Avatar({
  initials, colors, size = 52,
}: { initials: string; colors?: string[]; size?: number }) {
  // Black & gold house style: dark disc, gold ring, gold initials.
  // (`colors` kept in the signature for future per-closer photos/tints.)
  void colors;
  return (
    <View
      style={{
        width: size, height: size, borderRadius: size / 2,
        backgroundColor: '#1d1a10',
        borderWidth: Math.max(2, size * 0.04), borderColor: 'rgba(255,195,0,.6)',
        alignItems: 'center', justifyContent: 'center',
      }}
    >
      <Text style={{ color: T.roseSoft, fontWeight: '800', fontSize: size * 0.3 }}>{initials}</Text>
    </View>
  );
}

export function Btn({
  title, onPress, ghost, disabled, style,
}: {
  title: string; onPress: () => void; ghost?: boolean; disabled?: boolean; style?: ViewStyle;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.8}
      style={[s.btn, ghost && s.btnGhost, disabled && { opacity: 0.5 }, style]}
    >
      <Text style={[s.btnTxt, ghost ? { color: T.ink2 } : null]}>{title}</Text>
    </TouchableOpacity>
  );
}

export function Input(props: TextInputProps) {
  return <TextInput placeholderTextColor={T.muted} {...props} style={[s.input, props.style]} />;
}

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function Loading() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: T.shell }}>
      <ActivityIndicator color={T.rose} size="large" />
    </View>
  );
}

export function EmptyMsg({ text }: { text: string }) {
  return <Text style={s.empty}>{text}</Text>;
}

const s = StyleSheet.create({
  chip: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999 },
  chipTxt: { fontSize: 10, fontWeight: '700', letterSpacing: 0.5 },
  btn: {
    backgroundColor: T.rose, borderRadius: 12, paddingVertical: 13,
    alignItems: 'center', marginTop: 11,
  },
  btnGhost: { backgroundColor: T.card2, borderWidth: 1, borderColor: T.line },
  btnTxt: { color: T.onGold, fontWeight: '700', fontSize: 13.5 },
  input: {
    backgroundColor: T.card2, borderWidth: 1, borderColor: T.line, color: T.ink,
    borderRadius: 12, padding: 13, fontSize: 14, marginTop: 10,
  },
  card: {
    backgroundColor: T.card, borderWidth: 1, borderColor: T.line,
    borderRadius: T.r, padding: 14, marginBottom: 10,
  },
  empty: {
    textAlign: 'center', color: T.muted, fontSize: 13.5,
    paddingVertical: 60, paddingHorizontal: 30, lineHeight: 21,
  },
});
