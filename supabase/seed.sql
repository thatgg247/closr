-- CLOSR seed roster — run AFTER schema.sql.
-- Replace these with your real closers whenever you're ready
-- (Supabase Dashboard → Table Editor → closers).

insert into public.closers
(name, initials, niche, years_closing, close_rate, avg_ticket_cents, ticket_label, revenue_closed_label, tags, bio, streak_label, gradient) values
('Jasmine Carter','JC','High-Ticket Coaching',7,38,850000,'$8.5k','$2.4M','{"One-call closer","Objection assassin","Zoom native"}','"I don''t chase — I close. Send me your warm leads and watch your calendar turn into a cash register."','🔥 11-deal streak','{#ff5f6d,#b8236b}'),
('Marcus Reed','MR','B2B SaaS',9,31,2400000,'$24k','$5.1M','{"Enterprise whisperer","Demo-to-close","Multi-threading pro"}','"Nine years turning ''send me a deck'' into signed annual contracts. Procurement doesn''t scare me."','🏆 Top 1% ACV','{#396afc,#2948ff}'),
('Deja Williams','DW','Solar',5,42,3200000,'$32k','$3.8M','{"Same-day closer","Kitchen-table pro","Finance stacking"}','"42% close rate in-home. If they let me past the front door, the panels are going on the roof."','☀️ 63 installs YTD','{#f7971e,#d4540a}'),
('Tony Alvarez','TA','Real Estate Wholesaling',6,29,1500000,'$15k','$1.9M','{"Cold-call cowboy","Motivated-seller magnet","Fast contracts"}','"I lock up contracts before your competitors finish their voicemail script."','📄 8 contracts/mo','{#11998e,#0b6e63}'),
('Simone Baptiste','SB','Fitness & Wellness',4,45,420000,'$4.2k','$1.1M','{"DM-to-close","Empathy seller","Renewal queen"}','"Your leads don''t need pressure, they need a plan. I sell transformations — 45% of the time, every time."','💪 92% retention','{#fc5c7d,#6a3093}'),
('Devon King','DK','Agency Retainers',8,33,600000,'$6k/mo','$2.7M','{"Retainer stacker","Scope-creep slayer","Audit-call ace"}','"I close monthly retainers, not one-night projects. Your MRR is about to get very comfortable."','📈 41 retainers','{#7f00ff,#4a00b0}'),
('Aaliyah Grant','AG','Life Insurance / IUL',5,36,280000,'$2.8k AP','$940k','{"Phone-only","Referral machine","Compliance clean"}','"Licensed in 23 states and allergic to ''let me think about it.'' Families trust me — carriers love me."','☎️ 200 dials/day','{#c94b8c,#8e2467}'),
('Chris Okafor','CO','E-com Masterminds',6,40,970000,'$9.7k','$2.2M','{"Webinar closer","Payment-plan wizard","Community builder"}','"Your webinar attendees are one conversation away from enrolling. I''m that conversation."','🛒 4.9★ from clients','{#f953c6,#b91d73}'),
('Bri Thompson','BT','Credit & Funding',3,44,350000,'$3.5k','$760k','{"Speed-to-lead","Text-first","Upsell natural"}','"I answer leads in under 90 seconds. By minute five, they''ve already picked a package."','⚡ 90-sec response','{#00b09b,#087f6e}'),
('Xavier Holmes','XH','Med Spa & Aesthetics',7,35,1100000,'$11k','$1.8M','{"Consult-to-close","Luxury positioning","Membership seller"}','"High-end clients buy confidence, not discounts. I''ve never once dropped the price to close."','💎 $11k avg pkg','{#8360c3,#2ebf91}');
