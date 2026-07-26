import React, { useState } from 'react';
import {
  KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text,
  TouchableOpacity, View,
} from 'react-native';
import { notify } from '../lib/notify';
import { T } from '../lib/theme';
import { Btn, Input } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types';

export default function AuthScreen() {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [role, setRole] = useState<UserRole>('business');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [company, setCompany] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!email || !password) { notify('Missing info', 'Email and password are required.'); return; }
    setBusy(true);
    const err = mode === 'in'
      ? await signIn(email.trim(), password)
      : await signUp(email.trim(), password, role, fullName.trim(), company.trim() || undefined);
    setBusy(false);
    if (err) notify(mode === 'in' ? 'Sign in failed' : 'Sign up failed', err);
    else if (mode === 'up') {
      notify('Almost there', 'Check your email to confirm your account, then sign in.');
      setMode('in');
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: T.shell }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={s.wrap} keyboardShouldPersistTaps="handled">
        <Text style={s.logo}>
          CLO<Text style={{ fontWeight: '300' }}>SR</Text>
        </Text>
        <Text style={s.tag}>closers that convert</Text>

        <View style={s.toggle}>
          {(['in', 'up'] as const).map((m) => (
            <TouchableOpacity
              key={m}
              style={[s.togBtn, mode === m && s.togOn]}
              onPress={() => setMode(m)}
            >
              <Text style={[s.togTxt, mode === m && { color: T.onGold }]}>
                {m === 'in' ? 'Sign in' : 'Create account'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {mode === 'up' && (
          <>
            <Text style={s.lbl}>I am a…</Text>
            <View style={s.roleRow}>
              {(['business', 'closer'] as UserRole[]).map((r) => (
                <TouchableOpacity
                  key={r}
                  style={[s.roleBtn, role === r && s.roleOn]}
                  onPress={() => setRole(r)}
                >
                  <Text style={s.roleEmoji}>{r === 'business' ? '🏢' : '🎯'}</Text>
                  <Text style={[s.roleTxt, role === r && { color: T.ink }]}>
                    {r === 'business' ? 'Business hiring a closer' : 'Sales closer'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <Input placeholder="Full name" value={fullName} onChangeText={setFullName} />
            {role === 'business' && (
              <Input placeholder="Company / offer name" value={company} onChangeText={setCompany} />
            )}
          </>
        )}

        <Input
          placeholder="Email" autoCapitalize="none" keyboardType="email-address"
          value={email} onChangeText={setEmail}
        />
        <Input placeholder="Password" secureTextEntry value={password} onChangeText={setPassword} />
        <Btn title={busy ? '…' : mode === 'in' ? 'Sign in' : 'Create account'} onPress={submit} disabled={busy} />

        <Text style={s.fine}>
          Businesses swipe on vetted closers. Closers manage their profile and deals.
          The house always gets its cut. 👑
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  wrap: { flexGrow: 1, justifyContent: 'center', padding: 26 },
  logo: { fontSize: 44, fontWeight: '800', letterSpacing: 3, color: T.rose, textAlign: 'center' },
  tag: { color: T.muted, textAlign: 'center', marginTop: 4, marginBottom: 28, letterSpacing: 1 },
  toggle: {
    flexDirection: 'row', backgroundColor: T.card, borderRadius: 12,
    borderWidth: 1, borderColor: T.line, padding: 4, marginBottom: 16,
  },
  togBtn: { flex: 1, paddingVertical: 10, borderRadius: 9, alignItems: 'center' },
  togOn: { backgroundColor: T.rose },
  togTxt: { color: T.muted, fontWeight: '700', fontSize: 13 },
  lbl: { color: T.muted, fontSize: 11, letterSpacing: 0.8, marginBottom: 8, textTransform: 'uppercase' },
  roleRow: { flexDirection: 'row', gap: 10, marginBottom: 4 },
  roleBtn: {
    flex: 1, backgroundColor: T.card, borderWidth: 1, borderColor: T.line,
    borderRadius: 14, padding: 14, alignItems: 'center', gap: 6,
  },
  roleOn: { borderColor: T.rose, backgroundColor: 'rgba(31,111,235,.07)' },
  roleEmoji: { fontSize: 22 },
  roleTxt: { color: T.muted, fontSize: 11.5, fontWeight: '600', textAlign: 'center' },
  fine: { color: T.muted, fontSize: 11.5, textAlign: 'center', marginTop: 22, lineHeight: 17 },
});
