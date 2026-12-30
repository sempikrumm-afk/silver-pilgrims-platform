begin;
select plan(12);

-- Users: LM, Player A, Google OAuth user (testing metadata extraction), and Anonymous TV
insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, is_anonymous, created_at, updated_at)
values
  ('a1000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 's1-lm@test.local', 'x', now(), '{"provider":"email","providers":["email"]}', '{"display_name":"Stage1 LM"}', false, now(), now()),
  ('a1000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 's1-pa@test.local', 'x', now(), '{"provider":"email","providers":["email"]}', '{"display_name":"Stage1 Player"}', false, now(), now()),
  ('a1000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 's1-google@test.local', 'x', now(), '{"provider":"google","providers":["google"]}', '{"full_name":"Aragorn OAuth","picture":"https://lh3.googleusercontent.com/test-avatar"}', false, now(), now()),
  ('a1000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 's1-badav@test.local', 'x', now(), '{"provider":"google","providers":["google"]}', '{"name":"Bad Avatar","avatar_url":"javascript:alert(1)"}', false, now(), now()),
  ('a1000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', null, '', null, '{}', '{}', true, now(), now());

-- 1-2. Google OAuth profile metadata extraction & https-only avatar guard
select is(
  (select display_name || '|' || coalesce(avatar_url, '') from public.profiles where id = 'a1000000-0000-0000-0000-000000000003'),
  'Aragorn OAuth|https://lh3.googleusercontent.com/test-avatar',
  'Google OAuth metadata populates display_name and https avatar_url'
);
select is(
  (select avatar_url from public.profiles where id = 'a1000000-0000-0000-0000-000000000004'),
  null,
  'Non-https avatar_url rejected by handle_new_auth_user'
);

-- Seed Campaign A & B + assets + maps + char + token + capability TV device
insert into public.campaigns (id, slug, name, created_by, table_display_enabled, table_display_token_version, table_display_token_hash)
values
  ('b1000000-0000-0000-0000-00000000000a', 's1-camp-a', 'Stage1 A', 'a1000000-0000-0000-0000-000000000001', true, 2, 'hash-v2'),
  ('b1000000-0000-0000-0000-00000000000b', 's1-camp-b', 'Stage1 B', 'a1000000-0000-0000-0000-000000000001', false, 1, null);

insert into public.campaign_members (campaign_id, user_id, role) values
  ('b1000000-0000-0000-0000-00000000000a', 'a1000000-0000-0000-0000-000000000001', 'owner'),
  ('b1000000-0000-0000-0000-00000000000a', 'a1000000-0000-0000-0000-000000000002', 'player');

insert into public.assets (id, campaign_id, storage_path, mime_type, byte_size, visibility, created_by) values
  ('c1000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-00000000000a', 'campaigns/b1000000-0000-0000-0000-00000000000a/campaign/maps/s1.png', 'image/png', 100, 'campaign', 'a1000000-0000-0000-0000-000000000001'),
  ('c1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-00000000000a', 'campaigns/b1000000-0000-0000-0000-00000000000a/campaign/portraits/a1000000-0000-0000-0000-000000000002/p1.png', 'image/png', 100, 'campaign', 'a1000000-0000-0000-0000-000000000002'),
  ('c1000000-0000-0000-0000-000000000003', 'b1000000-0000-0000-0000-00000000000b', 'campaigns/b1000000-0000-0000-0000-00000000000b/campaign/portraits/other/p2.png', 'image/png', 100, 'campaign', 'a1000000-0000-0000-0000-000000000001');

insert into public.maps (id, campaign_id, slug, title, image_asset_id) values
  ('d1000000-0000-0000-0000-00000000000a', 'b1000000-0000-0000-0000-00000000000a', 's1-world', 'S1 World', 'c1000000-0000-0000-0000-000000000001');

insert into public.entities (id, campaign_id, entity_type, slug, display_name) values
  ('e1000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-00000000000a', 'character', 'boromir-s1', 'Boromir');

insert into public.characters (id, campaign_id, entity_type, owner_user_id, name, heroic_culture_label, calling_label) values
  ('e1000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-00000000000a', 'character', 'a1000000-0000-0000-0000-000000000002', 'Boromir', 'Bardings', 'Captain');

insert into public.map_tokens (id, campaign_id, map_id, entity_id, token_type, label, norm_x, norm_y, is_visible_to_players) values
  ('f1000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-00000000000a', 'd1000000-0000-0000-0000-00000000000a', 'e1000000-0000-0000-0000-000000000001', 'character', 'Boromir', 0.5, 0.5, true);

insert into public.display_devices (id, campaign_id, name, auth_user_id, paired_at, expires_at, device_kind, token_version, created_by) values
  ('f2000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-00000000000a', 'CapTV', 'a1000000-0000-0000-0000-000000000005', now(), now() + interval '1 day', 'capability_url', 2, 'a1000000-0000-0000-0000-000000000001');

-- 3. table_display_token_hash hidden from authenticated role
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"a1000000-0000-0000-0000-000000000001","role":"authenticated","is_anonymous":false}', true);
select throws_ok(
  $$select table_display_token_hash from public.campaigns$$,
  '42501', null, 'Column grant hides table_display_token_hash from authenticated role'
);

-- 4. set_campaign_invite_code rejects short codes when enabled
select throws_ok(
  $$select public.set_campaign_invite_code('b1000000-0000-0000-0000-00000000000a', 'ABC', true)$$,
  '22023', null, 'Short invite code rejected when enabled=true'
);

-- 5. Valid invite code sets invite_enabled and invite_updated_at
select lives_ok(
  $$select public.set_campaign_invite_code('b1000000-0000-0000-0000-00000000000a', 'SP-AB12-CD34', true)$$,
  'Valid invite code accepted'
);
select is(
  (select invite_enabled and invite_updated_at is not null from public.campaigns where id = 'b1000000-0000-0000-0000-00000000000a'),
  true, 'invite_enabled and invite_updated_at populated'
);

-- 6-8. Player A updates own portrait via set_character_portrait & syncs token; rejects cross-campaign asset
select set_config('request.jwt.claims', '{"sub":"a1000000-0000-0000-0000-000000000002","role":"authenticated","is_anonymous":false}', true);
select throws_ok(
  $$select public.set_character_portrait('e1000000-0000-0000-0000-000000000001', 'c1000000-0000-0000-0000-000000000003')$$,
  '23503', null, 'set_character_portrait rejects cross-campaign asset'
);
select is(
  (select portrait_asset_id from public.set_character_portrait('e1000000-0000-0000-0000-000000000001', 'c1000000-0000-0000-0000-000000000002')),
  'c1000000-0000-0000-0000-000000000002'::uuid, 'Owner sets character portrait via RPC'
);
select is(
  (select icon_asset_id from public.map_tokens where id = 'f1000000-0000-0000-0000-000000000001'),
  'c1000000-0000-0000-0000-000000000002'::uuid, 'Existing map token synced with new portrait asset'
);

-- 9-12. TV token_version enforcement (instant denial even while revoked_at IS NULL!)
select set_config('request.jwt.claims', '{"sub":"a1000000-0000-0000-0000-000000000005","role":"authenticated","is_anonymous":true}', true);
select is((select count(*) from public.map_tokens), 1::bigint, 'Active capability TV (v2 == v2) reads visible token');

reset role;
update public.campaigns set table_display_token_version = 3 where id = 'b1000000-0000-0000-0000-00000000000a';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"a1000000-0000-0000-0000-000000000005","role":"authenticated","is_anonymous":true}', true);
select is((select count(*) from public.map_tokens), 0::bigint, 'Version mismatch (v2 != v3) IMMEDIATELY denies TV even with revoked_at IS NULL');

reset role;
update public.campaigns set table_display_token_version = 2, table_display_enabled = false where id = 'b1000000-0000-0000-0000-00000000000a';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"a1000000-0000-0000-0000-000000000005","role":"authenticated","is_anonymous":true}', true);
select is((select count(*) from public.map_tokens), 0::bigint, 'table_display_enabled=false IMMEDIATELY denies TV');

select * from finish();
rollback;
