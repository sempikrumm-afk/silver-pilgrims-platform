begin;
select plan(34);

-- Users: LM (owner), Player A, Outsider (non-member), and active anonymous capability TV device
insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, is_anonymous, created_at, updated_at)
values
  ('a3000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 't3a-lm@test.local', 'x', now(), '{"provider":"email","providers":["email"]}', '{"display_name":"Task3A LM"}', false, now(), now()),
  ('a3000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 't3a-pa@test.local', 'x', now(), '{"provider":"email","providers":["email"]}', '{"display_name":"Task3A Player A"}', false, now(), now()),
  ('a3000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 't3a-out@test.local', 'x', now(), '{"provider":"email","providers":["email"]}', '{"display_name":"Task3A Outsider"}', false, now(), now()),
  ('a3000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', null, '', null, '{}', '{}', true, now(), now());

insert into public.campaigns (id, slug, name, created_by, table_display_enabled, table_display_token_version, table_display_token_hash)
values
  ('b3000000-0000-0000-0000-00000000000a', 'task3a-camp-a', 'Task 3A Campaign A', 'a3000000-0000-0000-0000-000000000001', true, 1, 't3a-hash-v1'),
  ('b3000000-0000-0000-0000-00000000000b', 'task3a-camp-b', 'Task 3A Campaign B', 'a3000000-0000-0000-0000-000000000003', false, 1, null);

insert into public.campaign_members (campaign_id, user_id, role)
values
  ('b3000000-0000-0000-0000-00000000000a', 'a3000000-0000-0000-0000-000000000001', 'owner'),
  ('b3000000-0000-0000-0000-00000000000a', 'a3000000-0000-0000-0000-000000000002', 'player'),
  ('b3000000-0000-0000-0000-00000000000b', 'a3000000-0000-0000-0000-000000000003', 'owner');

insert into public.display_devices (id, campaign_id, name, auth_user_id, paired_at, expires_at, device_kind, token_version, created_by)
values
  ('c3000000-0000-0000-0000-000000000001', 'b3000000-0000-0000-0000-00000000000a', 'Task3A TV', 'a3000000-0000-0000-0000-000000000004', now(), now() + interval '1 day', 'capability_url', 1, 'a3000000-0000-0000-0000-000000000001');

-- Switch to Loremaster (owner of Campaign A)
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"a3000000-0000-0000-0000-000000000001","role":"authenticated","is_anonymous":false}', true);

-- 1. LM inserts campaign-visible custom positioned place
select lives_ok(
  $$insert into public.atlas_places (id, campaign_id, map_key, name, category, x, y, hex_q, hex_r, description, visibility, created_by)
    values ('d3000000-0000-0000-0000-000000000001', 'b3000000-0000-0000-0000-00000000000a', 'world', 'Watcher Cairn', 'Landmark', 812.5, 920.25, 12, 18, 'An old stone cairn overlooking the ford.', 'campaign', 'a3000000-0000-0000-0000-000000000001')$$,
  'LM can insert campaign-visible positioned place'
);

-- 2. LM inserts loremaster-only custom place
select lives_ok(
  $$insert into public.atlas_places (id, campaign_id, map_key, name, category, x, y, description, visibility, created_by)
    values ('d3000000-0000-0000-0000-000000000002', 'b3000000-0000-0000-0000-00000000000a', 'world', 'Hidden Orc Camp', 'Stronghold', 950, 880, 'Secret staging ground.', 'loremaster', 'a3000000-0000-0000-0000-000000000001')$$,
  'LM can insert loremaster-only place'
);

-- 3. LM inserts unpositioned place (x is null, y is null)
insert into public.atlas_places (id, campaign_id, map_key, name, category, x, y, description, visibility, created_by)
values ('d3000000-0000-0000-0000-000000000003', 'b3000000-0000-0000-0000-00000000000a', 'dolAmroth', 'Unplaced Harbour', 'Harbor', null, null, 'No coordinates yet.', 'campaign', 'a3000000-0000-0000-0000-000000000001');
select is(
  (select (x is null and y is null)::text from public.atlas_places where id = 'd3000000-0000-0000-0000-000000000003'),
  'true',
  'Unpositioned place preserves null x/y coordinates'
);

-- 4. LM inserts built-in override (built_in_key = 'Rivendell')
select lives_ok(
  $$insert into public.atlas_places (id, campaign_id, map_key, built_in_key, name, category, x, y, description, visibility, is_hidden_built_in, created_by)
    values ('d3000000-0000-0000-0000-000000000004', 'b3000000-0000-0000-0000-00000000000a', 'world', 'Rivendell', 'Rivendell', 'Landmark', 807, 337, 'Updated public lore for Rivendell.', 'campaign', false, 'a3000000-0000-0000-0000-000000000001')$$,
  'LM can insert built-in place override'
);

-- 5. Duplicate (campaign_id, map_key, built_in_key) rejected
select throws_ok(
  $$insert into public.atlas_places (campaign_id, map_key, built_in_key, name, category, visibility)
    values ('b3000000-0000-0000-0000-00000000000a', 'world', 'Rivendell', 'Rivendell Dup', 'Landmark', 'campaign')$$,
  '23505', null, 'Duplicate (campaign_id, map_key, built_in_key) rejected by partial unique index'
);

-- 6. LM updates a place
with upd as (
  update public.atlas_places set description = 'Weathered cairn overlooking the ford.'
  where id = 'd3000000-0000-0000-0000-000000000001'
  returning id
)
select is((select count(*) from upd), 1::bigint, 'LM can update atlas_places');

-- 7. LM inserts private note on a campaign-visible place
select lives_ok(
  $$insert into public.atlas_place_private_notes (campaign_id, place_id, loremaster_notes)
    values ('b3000000-0000-0000-0000-00000000000a', 'd3000000-0000-0000-0000-000000000001', 'Barrow-wight sleeps beneath the stones.')$$,
  'LM can insert private notes for a campaign-visible place'
);

-- 8. LM inserts visible and hidden Company positions
select lives_ok(
  $$insert into public.atlas_company_positions (campaign_id, map_key, label, x, y, hex_q, hex_r, is_visible_to_players, updated_by)
    values
      ('b3000000-0000-0000-0000-00000000000a', 'world', 'The Silver Pilgrims', 807, 337, 12, -14, true, 'a3000000-0000-0000-0000-000000000001'),
      ('b3000000-0000-0000-0000-00000000000a', 'dolAmroth', 'Hidden Scout Party', 420, 310, null, null, false, 'a3000000-0000-0000-0000-000000000001')$$,
  'LM can upsert visible and hidden Company positions'
);

-- 9. LM sees all rows across all 3 tables
select is(
  (select (select count(*) from public.atlas_places where campaign_id = 'b3000000-0000-0000-0000-00000000000a')
    || ',' || (select count(*) from public.atlas_place_private_notes where campaign_id = 'b3000000-0000-0000-0000-00000000000a')
    || ',' || (select count(*) from public.atlas_company_positions where campaign_id = 'b3000000-0000-0000-0000-00000000000a')),
  '4,1,2',
  'LM sees all 4 places, 1 private note, and 2 Company positions'
);

-- 10. Cross-campaign composite FK rejected on atlas_place_private_notes
reset role;
select throws_ok(
  $$insert into public.atlas_place_private_notes (campaign_id, place_id, loremaster_notes)
    values ('b3000000-0000-0000-0000-00000000000b', 'd3000000-0000-0000-0000-000000000001', 'Cross-tenant leak')$$,
  '23503', null, 'Cross-campaign composite FK rejected on atlas_place_private_notes'
);

-- Switch to Player A
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"a3000000-0000-0000-0000-000000000002","role":"authenticated","is_anonymous":false}', true);

-- 11–13. Player A read boundaries
select is((select count(*) from public.atlas_places where campaign_id = 'b3000000-0000-0000-0000-00000000000a'), 3::bigint, 'Player A sees only 3 campaign-visible places (loremaster place hidden)');
select is((select count(*) from public.atlas_place_private_notes), 0::bigint, 'Player A sees 0 rows in atlas_place_private_notes');
select is((select count(*) from public.atlas_company_positions where campaign_id = 'b3000000-0000-0000-0000-00000000000a'), 1::bigint, 'Player A sees only visible Company position');

-- 14–20. Player A blocked from all writes on all 3 tables
select throws_ok(
  $$insert into public.atlas_places (campaign_id, map_key, name, category, visibility)
    values ('b3000000-0000-0000-0000-00000000000a', 'world', 'Player Pin', 'Landmark', 'campaign')$$,
  '42501', null, 'Player A blocked from inserting into atlas_places'
);
with upd as (
  update public.atlas_places set name = 'Hacked' where id = 'd3000000-0000-0000-0000-000000000001' returning id
)
select is((select count(*) from upd), 0::bigint, 'Player A cannot update atlas_places');
with del as (
  delete from public.atlas_places where id = 'd3000000-0000-0000-0000-000000000001' returning id
)
select is((select count(*) from del), 0::bigint, 'Player A cannot delete atlas_places');
select throws_ok(
  $$insert into public.atlas_place_private_notes (campaign_id, place_id, loremaster_notes)
    values ('b3000000-0000-0000-0000-00000000000a', 'd3000000-0000-0000-0000-000000000003', 'Player note')$$,
  '42501', null, 'Player A blocked from inserting into atlas_place_private_notes'
);
select throws_ok(
  $$insert into public.atlas_company_positions (campaign_id, map_key, label, x, y)
    values ('b3000000-0000-0000-0000-00000000000a', 'world', 'Hijack', 1, 1)$$,
  '42501', null, 'Player A blocked from inserting into atlas_company_positions'
);
with upd as (
  update public.atlas_company_positions set x = 0 where campaign_id = 'b3000000-0000-0000-0000-00000000000a' and map_key = 'world' returning campaign_id
)
select is((select count(*) from upd), 0::bigint, 'Player A cannot update atlas_company_positions');
with del as (
  delete from public.atlas_company_positions where campaign_id = 'b3000000-0000-0000-0000-00000000000a' and map_key = 'world' returning campaign_id
)
select is((select count(*) from del), 0::bigint, 'Player A cannot delete atlas_company_positions');

-- 21–24. Active paired anonymous Table Display device
select set_config('request.jwt.claims', '{"sub":"a3000000-0000-0000-0000-000000000004","role":"authenticated","is_anonymous":true}', true);
select is((select count(*) from public.atlas_places where campaign_id = 'b3000000-0000-0000-0000-00000000000a'), 3::bigint, 'Active TV sees only 3 campaign-visible places');
select is((select count(*) from public.atlas_place_private_notes), 0::bigint, 'Active TV sees 0 rows in atlas_place_private_notes');
select is((select count(*) from public.atlas_company_positions where campaign_id = 'b3000000-0000-0000-0000-00000000000a'), 1::bigint, 'Active TV sees only visible Company position');
select throws_ok(
  $$insert into public.atlas_places (campaign_id, map_key, name, category, visibility)
    values ('b3000000-0000-0000-0000-00000000000a', 'world', 'TV Pin', 'Landmark', 'campaign')$$,
  '42501', null, 'Active TV blocked from inserting into atlas_places'
);

-- 25–27. Outsider (non-member of Campaign A)
select set_config('request.jwt.claims', '{"sub":"a3000000-0000-0000-0000-000000000003","role":"authenticated","is_anonymous":false}', true);
select is((select count(*) from public.atlas_places where campaign_id = 'b3000000-0000-0000-0000-00000000000a'), 0::bigint, 'Outsider sees 0 rows in Campaign A atlas_places');
select is((select count(*) from public.atlas_place_private_notes where campaign_id = 'b3000000-0000-0000-0000-00000000000a'), 0::bigint, 'Outsider sees 0 rows in Campaign A atlas_place_private_notes');
select is((select count(*) from public.atlas_company_positions where campaign_id = 'b3000000-0000-0000-0000-00000000000a'), 0::bigint, 'Outsider sees 0 rows in Campaign A atlas_company_positions');

-- 28. LM deletes place and private note cascades cleanly
select set_config('request.jwt.claims', '{"sub":"a3000000-0000-0000-0000-000000000001","role":"authenticated","is_anonymous":false}', true);
delete from public.atlas_places where id = 'd3000000-0000-0000-0000-000000000001';
select is(
  (select count(*) from public.atlas_place_private_notes where place_id = 'd3000000-0000-0000-0000-000000000001'),
  0::bigint,
  'Deleting atlas_places row cascades to atlas_place_private_notes'
);

-- 29–34. public_table_state allowlist for displayMode / atlasMapKey
select lives_ok(
  $$update public.campaigns
    set public_table_state = '{"displayMode":"world_atlas","atlasMapKey":"dolAmroth","showCompanySeal":true}'::jsonb
    where id = 'b3000000-0000-0000-0000-00000000000a'$$,
  'Valid displayMode=world_atlas and atlasMapKey=dolAmroth update succeeds'
);
select lives_ok(
  $$update public.campaigns
    set public_table_state = '{"displayMode":"custom_map","atlasMapKey":"world","revealedSceneTitle":"Harbor Gate"}'::jsonb
    where id = 'b3000000-0000-0000-0000-00000000000a'$$,
  'Valid displayMode=custom_map and atlasMapKey=world update succeeds'
);
select throws_ok(
  $$update public.campaigns
    set public_table_state = '{"displayMode":"gm_secret_map"}'::jsonb
    where id = 'b3000000-0000-0000-0000-00000000000a'$$,
  '23514', null, 'Invalid displayMode rejected by CHECK constraint'
);
select throws_ok(
  $$update public.campaigns
    set public_table_state = '{"atlasMapKey":"mordorSecret"}'::jsonb
    where id = 'b3000000-0000-0000-0000-00000000000a'$$,
  '23514', null, 'Invalid atlasMapKey rejected by CHECK constraint'
);
select throws_ok(
  $$update public.campaigns
    set public_table_state = '{"displayMode":null}'::jsonb
    where id = 'b3000000-0000-0000-0000-00000000000a'$$,
  '23514', null, 'Non-string displayMode rejected by CHECK constraint'
);
select throws_ok(
  $$update public.campaigns
    set public_table_state = '{"displayMode":"world_atlas","gmNotes":"secret","secretPins":[]}'::jsonb
    where id = 'b3000000-0000-0000-0000-00000000000a'$$,
  '23514', null, 'Private GM keys rejected from public_table_state'
);

select * from finish();
rollback;
