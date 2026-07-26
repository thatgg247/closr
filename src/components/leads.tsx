import React, { useState } from 'react';
import {
  Modal, StyleSheet, Text, TouchableOpacity, View,
} from 'react-native';
import { T, fmt } from '../lib/theme';
import { notify } from '../lib/notify';
import { Lead, LeadStatus } from '../types';
import * as api from '../services/api';
import { Btn, Card, Input } from './ui';

export const LEAD_LABEL: Record<LeadStatus, string> = {
  new: 'New lead',
  contacted: 'Contacted',
  call_booked: 'Call booked',
  closed_won: 'Closed 💰',
  closed_lost: 'Lost',
};

const LEAD_COLOR: Record<LeadStatus, { bg: string; fg: string }> = {
  new: { bg: 'rgba(31,111,235,.12)', fg: T.roseSoft },
  contacted: { bg: 'rgba(217,161,59,.15)', fg: T.warn },
  call_booked: { bg: 'rgba(31,160,142,.18)', fg: '#4ecdc4' },
  closed_won: { bg: 'rgba(63,174,114,.18)', fg: '#6ee7a0' },
  closed_lost: { bg: 'rgba(132,125,114,.18)', fg: T.muted },
};

const NEXT: Partial<Record<LeadStatus, { to: LeadStatus; label: string }>> = {
  new: { to: 'contacted', label: 'Mark contacted' },
  contacted: { to: 'call_booked', label: 'Call booked' },
};

export function LeadChip({ status }: { status: LeadStatus }) {
  const c = LEAD_COLOR[status];
  return (
    <View style={[s.chip, { backgroundColor: c.bg }]}>
      <Text style={[s.chipTxt, { color: c.fg }]}>{LEAD_LABEL[status].toUpperCase()}</Text>
    </View>
  );
}

/**
 * One lead in the pipeline, with its advance / close / lost controls.
 * Used by both the business Deals tab and the Closer Portal.
 */
export function LeadCard({
  lead, defaultAmountCents, onChanged,
}: {
  lead: Lead;
  defaultAmountCents?: number | null;
  onChanged: () => void;
}) {
  const [closing, setClosing] = useState(false);
  const [amt, setAmt] = useState(
    defaultAmountCents ? String(Math.round(defaultAmountCents / 100)) : ''
  );

  const advance = async (to: LeadStatus) => {
    try {
      await api.updateLead(lead.id, { status: to });
      if (to === 'closed_won') notify('💰 Deal closed', 'The sale and your platform cut were logged automatically.');
      onChanged();
    } catch (e: any) { notify('Hmm', e.message); }
  };

  const closeWon = async () => {
    const cents = Math.round(parseFloat(amt || '0') * 100);
    if (!(cents > 0)) { notify('Enter the sale amount'); return; }
    try {
      await api.updateLead(lead.id, { status: 'closed_won', amount_cents: cents });
      setClosing(false);
      notify('💰 Deal closed — ' + fmt(cents), 'Commission logged automatically.');
      onChanged();
    } catch (e: any) { notify('Hmm', e.message); }
  };

  const next = NEXT[lead.status];
  const open = lead.status !== 'closed_won' && lead.status !== 'closed_lost';

  return (
    <Card>
      <View style={s.row}>
        <View style={{ flex: 1 }}>
          <Text style={s.name}>{lead.name}</Text>
          <Text style={s.meta}>
            {[lead.phone, lead.email].filter(Boolean).join(' · ') || '—'}
            {lead.source === 'ghl' ? '  ·  via GHL' : ''}
            {lead.status === 'closed_won' && lead.amount_cents ? `  ·  ${fmt(lead.amount_cents)}` : ''}
          </Text>
        </View>
        <LeadChip status={lead.status} />
      </View>

      {open && (
        <>
          {next && <Btn title={next.label} ghost onPress={() => advance(next.to)} />}
          <Btn title="💰 Closed the sale" onPress={() => setClosing(true)} />
          <TouchableOpacity onPress={() => advance('closed_lost')}>
            <Text style={s.lost}>mark as lost</Text>
          </TouchableOpacity>
        </>
      )}

      <Modal visible={closing} transparent animationType="fade">
        <View style={s.overlay}>
          <View style={s.modal}>
            <Text style={s.mTitle}>{lead.name} bought 🎉</Text>
            <Text style={s.mSub}>Final sale amount ($) — the platform cut logs automatically.</Text>
            <Input keyboardType="numeric" value={amt} onChangeText={setAmt} placeholder="Sale amount ($)" />
            <Btn title="Log the sale" onPress={closeWon} />
            <Btn title="Cancel" ghost onPress={() => setClosing(false)} />
          </View>
        </View>
      </Modal>
    </Card>
  );
}

const s = StyleSheet.create({
  chip: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999 },
  chipTxt: { fontSize: 10, fontWeight: '700', letterSpacing: 0.5 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  name: { color: T.ink, fontSize: 15, fontWeight: '700' },
  meta: { color: T.muted, fontSize: 11.5, marginTop: 2 },
  lost: { color: T.muted, fontSize: 11.5, textAlign: 'center', marginTop: 10, textDecorationLine: 'underline' },
  overlay: { flex: 1, backgroundColor: 'rgba(19,32,51,.5)', alignItems: 'center', justifyContent: 'center', padding: 26 },
  modal: { width: '100%', backgroundColor: T.card, borderWidth: 1, borderColor: T.line, borderRadius: 24, padding: 22 },
  mTitle: { color: T.ink, fontSize: 17, fontWeight: '800', textAlign: 'center' },
  mSub: { color: T.muted, fontSize: 12.5, textAlign: 'center', marginTop: 6, marginBottom: 8, lineHeight: 18 },
});
