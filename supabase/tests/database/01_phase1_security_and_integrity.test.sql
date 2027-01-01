begin;
select plan(33);

-- Create synthetic auth users (permanent LM, Player A, Player B, Campaign B player, and Anonymous TV)
insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, is_anonymous, created_at, updated_at)
values
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'lm@test.local', 'x', now(), '{"provider":"email","providers":["email"]}', '{"display_name":"Loremaster"}', false, now(), now()),
  ('10000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'player-a@test.local', 'x', now(), '{"provider":"email","providers":["email"]}', '{"display_name":"Player A"}', false, now(), now()),
  ('10000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'player-b@test.local', 'x', now(), '{"provider":"email","providers":["email"]}', '{"display_name":"Player B"}', false, now(), now()),
  ('10000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'other@test.local', 'x', now(), '{"provider":"email","providers":["email"]}', '{"display_name":"Outsider"}', false, now(), now()),
  ('10000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', null, '', null, '{}', '{}', true, now(), now()),
  ('10000000-0000-0000-0000-000000000006', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'authorized-lm@test.local', 'x', now(), '{"provider":"email","providers":["email"]}', '{"display_name":"Authorized Loremaster"}', false, now(), now()),
  ('10000000-0000-0000-0000-000000000007', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'viewer@test.local', 'x', now(), '{"provider":"email","providers":["email"]}', '{"display_name":"Viewer"}', false, now(), now());

-- Seed Campaigns A & B
insert into public.campaigns (id, slug, name, created_by)
values
  ('20000000-0000-0000-0000-00000000000a', 'silver-pilgrims-test', 'Silver Pilgrims (Test)', '10000000-0000-0000-0000-000000000001'),
  ('20000000-0000-0000-0000-00000000000b', 'other-campaign-test', 'Other Campaign (Test)', '10000000-0000-0000-0000-000000000004');

insert into public.campaign_private_state (campaign_id, gm_notes)
values
  ('20000000-0000-0000-0000-00000000000a', 'SECRET GM PLAN'),
  ('20000000-0000-0000-0000-00000000000b', 'OTHER SECRET');

insert into public.campaign_members (campaign_id, user_id, role)
values
  ('20000000-0000-0000-0000-00000000000a', '10000000-0000-0000-0000-000000000001', 'owner'),
  ('20000000-0000-0000-0000-00000000000a', '10000000-0000-0000-0000-000000000002', 'player'),
  ('20000000-0000-0000-0000-00000000000a', '10000000-0000-0000-0000-000000000003', 'player'),
  ('20000000-0000-0000-0000-00000000000a', '10000000-0000-0000-0000-000000000006', 'loremaster'),
  ('20000000-0000-0000-0000-00000000000a', '10000000-0000-0000-0000-000000000007', 'viewer'),
  ('20000000-0000-0000-0000-00000000000b', '10000000-0000-0000-0000-000000000004', 'owner');

-- Seed assets & maps
insert into public.assets (id, campaign_id, storage_path, mime_type, byte_size, visibility, created_by)
values
  ('30000000-0000-0000-0000-00000000000a', '20000000-0000-0000-0000-00000000000a', 'campaigns/20000000-0000-0000-0000-00000000000a/campaign/maps/world.png', 'image/png', 1024, 'campaign', '10000000-0000-0000-0000-000000000001'),
  ('30000000-0000-0000-0000-00000000000b', '20000000-0000-0000-0000-00000000000b', 'campaigns/20000000-0000-0000-0000-00000000000b/campaign/maps/b.png', 'image/png', 1024, 'campaign', '10000000-0000-0000-0000-000000000004');

insert into public.maps (id, campaign_id, slug, title, image_asset_id)
values
  ('40000000-0000-0000-0000-00000000000a', '20000000-0000-0000-0000-00000000000a', 'world', 'Middle-earth', '30000000-0000-0000-0000-00000000000a'),
  ('40000000-0000-0000-0000-00000000000b', '20000000-0000-0000-0000-00000000000b', 'world-b', 'Map B', '30000000-0000-0000-0000-00000000000b');

-- Entities & Characters (A1 owned by Player A, A2 owned by Player B, LocA is location subtype)
insert into public.entities (id, campaign_id, entity_type, slug, display_name)
values
  ('50000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-00000000000a', 'character', 'haleth', 'Haleth'),
  ('50000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-00000000000a', 'character', 'dori', 'Dori'),
  ('50000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-00000000000a', 'location', 'bree', 'Bree'),
  ('50000000-0000-0000-0000-000000000004', '20000000-0000-0000-0000-00000000000b', 'character', 'outsider-hero', 'Outsider Hero');

insert into public.characters (id, campaign_id, entity_type, owner_user_id, name, heroic_culture_label, calling_label, inspiration, wisdom_score, shadow_temporary, shadow_scars)
values
  ('50000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-00000000000a', 'character', '10000000-0000-0000-0000-000000000002', 'Haleth', 'Men of Bree', 'Warden', 1, 14, 5, 2),
  ('50000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-00000000000a', 'character', '10000000-0000-0000-0000-000000000003', 'Dori', 'Dwarves of Durin''s Folk', 'Champion', 0, 12, 0, 0),
  ('50000000-0000-0000-0000-000000000004', '20000000-0000-0000-0000-00000000000b', 'character', '10000000-0000-0000-0000-000000000004', 'Outsider Hero', 'Bardings', 'Captain', 1, 12, 0, 0);

insert into public.character_private_notes (campaign_id, character_id, loremaster_notes)
values ('20000000-0000-0000-0000-00000000000a', '50000000-0000-0000-0000-000000000001', 'HIDDEN HOOK');

insert into public.map_tokens (id, campaign_id, map_id, entity_id, token_type, label, norm_x, norm_y, is_visible_to_players)
values
  ('60000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-00000000000a', '40000000-0000-0000-0000-00000000000a', '50000000-0000-0000-0000-000000000001', 'character', 'Haleth', 0.4, 0.5, true),
  ('60000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-00000000000a', '40000000-0000-0000-0000-00000000000a', '50000000-0000-0000-0000-000000000002', 'character', 'Dori', 0.6, 0.5, false);

insert into public.display_devices (id, campaign_id, name, auth_user_id, paired_at, expires_at, device_kind, created_by)
values ('70000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-00000000000a', 'Living Room TV', '10000000-0000-0000-0000-000000000005', now(), now() + interval '1 day', 'paired_legacy', '10000000-0000-0000-0000-000000000001');

-- 1–4. AC-13: Composite campaign-scoped FK & subtype consistency
select throws_ok(
  $$insert into public.map_tokens (campaign_id, map_id, entity_id, token_type, label, norm_x, norm_y)
    values ('20000000-0000-0000-0000-00000000000a', '40000000-0000-0000-0000-00000000000a', '50000000-0000-0000-0000-000000000004', 'character', 'Cross', 0.5, 0.5)$$,
  '23503', null, 'AC-13: Cross-campaign map_token -> entity rejected by composite FK'
);
select throws_ok(
  $$insert into public.map_tokens (campaign_id, map_id, token_type, label, norm_x, norm_y)
    values ('20000000-0000-0000-0000-00000000000a', '40000000-0000-0000-0000-00000000000b', 'marker', 'BadMap', 0.5, 0.5)$$,
  '23503', null, 'AC-13: Cross-campaign map_token -> map rejected by composite FK'
);
select throws_ok(
  $$insert into public.characters (id, campaign_id, entity_type, owner_user_id, name, heroic_culture_label, calling_label)
    values ('50000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-00000000000a', 'character', '10000000-0000-0000-0000-000000000002', 'BreeAsChar', 'Men of Bree', 'Warden')$$,
  '23503', null, 'AC-13: characters row pointing to location entity rejected by subtype composite FK'
);
select throws_ok(
  $$update public.campaigns set public_table_state = '{"loremasterNotes":"leak"}'::jsonb where id = '20000000-0000-0000-0000-00000000000a'$$,
  '23514', null, 'AC-14: Disallowed private key rejected in public_table_state'
);

-- 5–6. Derived Shadow & condition view verification
select is(
  (select total_shadow from public.characters where id = '50000000-0000-0000-0000-000000000001'),
  7,
  'Shadow total generated as shadow_temporary (5) + shadow_scars (2) = 7'
);
select is(
  (select is_miserable::text || ',' || is_anguished::text from public.characters_with_conditions where id = '50000000-0000-0000-0000-000000000001'),
  'true,false',
  'Derived view marks Haleth miserable=true, anguished=false (7 vs Wis 14)'
);

-- Switch to Player A (permanent user)
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000002","role":"authenticated","is_anonymous":false}', true);

-- 7–13. AC-5, AC-10, AC-14: Player A isolation
select is((select count(*) from public.campaigns where id = '20000000-0000-0000-0000-00000000000b'), 0::bigint, 'AC-5: Player A cannot see Campaign B');
select is((select count(*) from public.characters where id = '50000000-0000-0000-0000-000000000004'), 0::bigint, 'AC-5: Player A cannot see Campaign B hero');
select is((select count(*) from public.character_private_notes), 0::bigint, 'AC-10: Player A sees 0 character_private_notes');
select is((select count(*) from public.campaign_private_state), 0::bigint, 'AC-14: Player A sees 0 campaign_private_state rows');
select is((select count(*) from public.map_tokens where is_visible_to_players = false), 0::bigint, 'AC-10: Player A cannot see hidden tokens');
select is((select count(*) from public.map_tokens where is_visible_to_players = true), 1::bigint, 'Player A sees visible tokens');

-- Player A cannot update Player B's character (0 rows affected under RLS)
with upd as (
  update public.characters set name = 'Hacked' where id = '50000000-0000-0000-0000-000000000002' returning id
)
select is((select count(*) from upd), 0::bigint, 'AC-10: Player A cannot update Player B character');

-- 14–16. AC-17: Player A cannot alter protected / derived fields on OWN character
select throws_ok(
  $$update public.characters set inspiration = 5 where id = '50000000-0000-0000-0000-000000000001'$$,
  '42501', null, 'AC-17: Player A blocked from directly editing inspiration'
);
select throws_ok(
  $$update public.characters set shadow_temporary = 0, exhaustion_level = 0 where id = '50000000-0000-0000-0000-000000000001'$$,
  '42501', null, 'AC-17: Player A blocked from directly editing shadow/exhaustion'
);
select throws_ok(
  $$update public.characters set fellowship_points = 99, level = 10 where id = '50000000-0000-0000-0000-000000000001'$$,
  '42501', null, 'AC-17: Player A blocked from directly editing fellowship_points/level'
);

-- 17–19. AC-18: Controlled-action RPC action_spend_inspiration
select is(
  (select inspiration from public.action_spend_inspiration('50000000-0000-0000-0000-000000000001', 'Saving throw')),
  0,
  'AC-18: Owning player spends 1 Inspiration via controlled RPC'
);
select throws_ok(
  $$select public.action_spend_inspiration('50000000-0000-0000-0000-000000000001', 'Again')$$,
  '22023', null, 'AC-18: Spending Inspiration at 0 fails'
);
select throws_ok(
  $$select public.action_spend_inspiration('50000000-0000-0000-0000-000000000002', 'Steal')$$,
  '42501', null, 'AC-18: Spending another player Inspiration fails'
);

-- 20. Player A CAN read own audit log entry
select is((select count(*) from public.character_action_log), 1::bigint, 'AC-18: Action audit entry recorded and readable by actor');

-- 21–28. Loremaster Console boundaries: owners and Loremasters are authorized; viewers are not
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000001","role":"authenticated","is_anonymous":false}', true);
select is((select count(*) from public.campaign_private_state where campaign_id = '20000000-0000-0000-0000-00000000000a'), 1::bigint, 'Owner can read private campaign state');
with upd as (
  update public.maps set title = 'Owner Console edit' where id = '40000000-0000-0000-0000-00000000000a' returning id
)
select is((select count(*) from upd), 1::bigint, 'Owner can use existing Loremaster map controls');

select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000006","role":"authenticated","is_anonymous":false}', true);
select is((select count(*) from public.campaign_private_state where campaign_id = '20000000-0000-0000-0000-00000000000a'), 1::bigint, 'Authorized Loremaster can read private campaign state');
select is((select count(*) from public.display_devices where campaign_id = '20000000-0000-0000-0000-00000000000a'), 1::bigint, 'Authorized Loremaster can read Table Display sessions');
with upd as (
  update public.maps set title = 'Loremaster Console edit' where id = '40000000-0000-0000-0000-00000000000a' returning id
)
select is((select count(*) from upd), 1::bigint, 'Authorized Loremaster can use existing map controls');

select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000007","role":"authenticated","is_anonymous":false}', true);
select is((select count(*) from public.campaign_private_state where campaign_id = '20000000-0000-0000-0000-00000000000a'), 0::bigint, 'Viewer cannot read private campaign state');
select is((select count(*) from public.display_devices where campaign_id = '20000000-0000-0000-0000-00000000000a'), 0::bigint, 'Viewer cannot read Table Display sessions');
with upd as (
  update public.maps set title = 'Viewer Console edit' where id = '40000000-0000-0000-0000-00000000000a' returning id
)
select is((select count(*) from upd), 0::bigint, 'Viewer cannot use Loremaster map controls');

-- Switch to Paired Anonymous TV Device
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000005","role":"authenticated","is_anonymous":true}', true);

-- 21–24. AC-9 & AC-16: Anonymous TV permissions and immediate revocation
select is((select count(*) from public.map_tokens where is_visible_to_players = true), 1::bigint, 'TV reads visible tokens');
select is((select count(*) from public.campaign_private_state), 0::bigint, 'AC-14: TV blocked from campaign_private_state');
select throws_ok(
  $$select public.action_spend_inspiration('50000000-0000-0000-0000-000000000001', 'TV hack')$$,
  '42501', null, 'AC-18: Anonymous TV device blocked from character actions'
);

-- Revoke TV device (as postgres) and verify immediate RLS denial
reset role;
update public.display_devices set revoked_at = now() where id = '70000000-0000-0000-0000-000000000001';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000005","role":"authenticated","is_anonymous":true}', true);
select is((select count(*) from public.map_tokens), 0::bigint, 'AC-16: Revoked TV immediately denied on map_tokens');
select throws_ok(
  $$select pairing_code_hash from public.display_devices$$,
  '42501', null, 'Column grant hides display_devices.pairing_code_hash from authenticated role'
);

select * from finish();
rollback;
