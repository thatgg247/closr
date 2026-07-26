import React, { useCallback, useState } from 'react';
import {
  Modal, ScrollView, StyleSheet, Text, View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { T, fmt } from '../../lib/theme';
import { notify } from '../../lib/notify';
import { Deal, Lead, Match, Offer } from '../../types';
import { useAuth } from '../../context/AuthContext';
import * as api from '../../services/api';
import { LeadCard } from '../../components/leads';
import { Avatar, Btn, Card, EmptyMsg, Input, Loading } from '../../components/ui';

export default function DealsScreen() {
  const { profile } = useAuth();
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState<Match[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [pct, setPct] = useState(5);

  // offer setup
  const [offerName, setOfferName] = useState('');
  const [offerPrice, setOfferPrice] = useState('');
  // add-lead modal
  const [adding, setAdding] = useState(false);
  const [leadName, setLeadName] = useState('');
  const [leadPhone, setLeadPhone] = useState('');
  const [leadEmail, setLeadEmail] = useState('');
  const [leadMatch, setLeadMatch] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!profile) return;
    try {
      const [ms, st, ofs, lds] = await Promise.all([
        api.getMyMatches(profile.id), api.getSettings(),
        api.getMyOffers(profile.id), api.getBusinessLeads(profile.id),
      ]);
      setActive(ms.filter((m) => m.status === 'active'));
      setPct(Number(st.residual_pct));
      setOffers(ofs);
      setLeads(lds);
      setDeals(await api.getDealsForMatches(ms.map((m) => m.id)));
      setReady(true);
    } catch (e: any) { notify('Could not load your pipeline', e.message); setReady(true); }
  }, [profile]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const saveOffer = async () => {
    if (!profile) return;
    const price = Math.round(parseFloat(offerPrice || '0') * 100);
    if (!offerName.trim() || !(price > 0)) {
      notify('Almost', 'Give your offer a name and a price.');
      return;
    }
    try {
      await api.createOffer(profile.id, offerName.trim(), price);
      setOfferName(''); setOfferPrice('');
      notify('Offer saved', 'New leads will default to this sale price.');
      load();
    } catch (e: any) { notify('Hmm', e.message); }
  };

  const addLead = async () => {
    if (!profile) return;
    if (!leadName.trim()) { notify('The lead needs a name'); return; }
    const matchId = leadMatch ?? active[0]?.id ?? null;
    try {
      await api.createLead({
        business_id: profile.id,
        name: leadName.trim(),
        phone: leadPhone.trim() || undefined,
        email: leadEmail.trim() || undefined,
        offer_id: offers[0]?.id ?? null,
        match_id: matchId,
      });
      setAdding(false); setLeadName(''); setLeadPhone(''); setLeadEmail('');
      load();
    } catch (e: any) { notify('Hmm', e.message); }
  };

  if (!ready) return <Loading />;

  const openLeads = leads.filter((l) => l.status !== 'closed_won' && l.status !== 'closed_lost');
  const doneLeads = leads.filter((l) => l.status === 'closed_won' || l.status === 'closed_lost');
  const offer = offers[0];

  return (
    <ScrollView style={s.wrap} contentContainerStyle={{ padding: 16 }}>
      <Text style={s.h}>Pipeline</Text>
      <Text style={s.sub}>
        Feed leads in, your closer works them, and every closed sale logs itself —
        including the {pct}% platform cut.
      </Text>

      {/* OFFER */}
      {!offer ? (
        <Card>
          <Text style={s.name}>What are you selling?</Text>
          <Text style={s.meta}>Set your offer once — it becomes the default sale price on every lead.</Text>
          <Input placeholder="Offer name (e.g. 12-week coaching program)" value={offerName} onChangeText={setOfferName} />
          <Input placeholder="Price ($)" keyboardType="numeric" value={offerPrice} onChangeText={setOfferPrice} />
          <Btn title="Save offer" onPress={saveOffer} />
        </Card>
      ) : (
        <Card>
          <View style={s.row}>
            <View style={{ flex: 1 }}>
              <Text style={s.name}>{offer.name}</Text>
              <Text style={s.meta}>default sale price {fmt(offer.price_cents)}</Text>
            </View>
            <Text style={{ fontSize: 20 }}>🎯</Text>
          </View>
        </Card>
      )}

      {/* CLOSERS + ADD LEAD */}
      {active.length === 0 ? (
        <EmptyMsg text={'No active closer yet.\nMatch with a closer and activate them — then the pipeline opens up.'} />
      ) : (
        <>
          {active.map((m) => {
            const won = leads.filter(
              (l) => l.match_id === m.id && l.status === 'closed_won'
            );
            const rev = won.reduce((sum, l) => sum + (l.amount_cents ?? 0), 0);
            return (
              <Card key={m.id}>
                <View style={s.row}>
                  <Avatar initials={m.closer?.initials ?? '?'} />
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={s.name}>{m.closer?.name}</Text>
                    <Text style={s.meta}>
                      {leads.filter((l) => l.match_id === m.id && l.status !== 'closed_won' && l.status !== 'closed_lost').length} leads in play
                      {' · '}{won.length} closed · {fmt(rev)}
                    </Text>
                  </View>
                </View>
                <Btn title="＋ Add a lead" onPress={() => { setLeadMatch(m.id); setAdding(true); }} />
              </Card>
            );
          })}

          {/* OPEN LEADS */}
          {openLeads.length > 0 && <Text style={s.section}>Leads in play</Text>}
          {openLeads.map((l) => (
            <LeadCard key={l.id} lead={l} defaultAmountCents={l.amount_cents ?? offer?.price_cents} onChanged={load} />
          ))}

          {/* CLOSED */}
          {doneLeads.length > 0 && <Text style={s.section}>Closed out</Text>}
          {doneLeads.slice(0, 12).map((l) => (
            <LeadCard key={l.id} lead={l} onChanged={load} />
          ))}
        </>
      )}

      {/* DEAL LOG */}
      {deals.length > 0 && (
        <Card>
          <Text style={[s.name, { marginBottom: 6 }]}>Deal log</Text>
          {deals.map((d) => (
            <View key={d.id} style={s.dealRow}>
              <View style={{ flex: 1 }}>
                <Text style={s.dealTitle}>{d.note || 'Deal'} — {fmt(d.amount_cents)}</Text>
                <Text style={s.meta}>{new Date(d.closed_at).toLocaleDateString()}</Text>
              </View>
              <Text style={s.cut}>cut: {fmt(d.platform_cut_cents)}</Text>
            </View>
          ))}
        </Card>
      )}

      {/* ADD LEAD MODAL */}
      <Modal visible={adding} transparent animationType="fade">
        <View style={s.overlay}>
          <View style={s.modal}>
            <Text style={s.mTitle}>New lead</Text>
            <Input placeholder="Name *" value={leadName} onChangeText={setLeadName} />
            <Input placeholder="Phone" keyboardType="phone-pad" value={leadPhone} onChangeText={setLeadPhone} />
            <Input placeholder="Email" autoCapitalize="none" keyboardType="email-address" value={leadEmail} onChangeText={setLeadEmail} />
            <Btn title="Add to pipeline" onPress={addLead} />
            <Btn title="Cancel" ghost onPress={() => setAdding(false)} />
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
  section: { color: T.muted, fontSize: 11, letterSpacing: 0.8, textTransform: 'uppercase', marginVertical: 10 },
  row: { flexDirection: 'row', alignItems: 'center' },
  name: { color: T.ink, fontSize: 15, fontWeight: '700' },
  meta: { color: T.muted, fontSize: 11.5, marginTop: 2 },
  dealRow: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: T.line,
  },
  dealTitle: { color: T.ink, fontSize: 13.5, fontWeight: '700' },
  cut: { color: T.teal, fontSize: 11.5, fontWeight: '700' },
  overlay: { flex: 1, backgroundColor: 'rgba(19,32,51,.5)', alignItems: 'center', justifyContent: 'center', padding: 26 },
  modal: { width: '100%', backgroundColor: T.card, borderWidth: 1, borderColor: T.line, borderRadius: 24, padding: 22 },
  mTitle: { color: T.ink, fontSize: 17, fontWeight: '800', textAlign: 'center', marginBottom: 4 },
});
