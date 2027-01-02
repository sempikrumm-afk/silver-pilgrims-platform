begin;
select plan(20);

-- Users: LM, Player A, Player B, and Anonymous TV device
insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, is_anonymous, created_at, updated_at)
values
  ('c2000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 't2a-lm@test.local', 'x', now(), '{"provider":"email","providers":["email"]}', '{"display_name":"Task2A LM"}', false, now(), now()),
  ('c2000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 't2a-pa@test.local', 'x', now(), '{"provider":"email","providers":["email"]}', '{"display_name":"Task2A Player A"}', false, now(), now()),
  ('c2000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 't2a-pb@test.local', 'x', now(), '{"provider":"email","providers":["email"]}', '{"display_name":"Task2A Player B"}', false, now(), now()),
  ('c2000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', null, '', null, '{}', '{}', true, now(), now());

insert into public.campaigns (id, slug, name, created_by, fellowship_pool)
values ('d2000000-0000-0000-0000-00000000000a', 'task2a-campaign', 'Task 2A Campaign', 'c2000000-0000-0000-0000-000000000001', 0);

insert into public.campaign_members (campaign_id, user_id, role)
values
  ('d2000000-0000-0000-0000-00000000000a', 'c2000000-0000-0000-0000-000000000001', 'owner'),
  ('d2000000-0000-0000-0000-00000000000a', 'c2000000-0000-0000-0000-000000000002', 'player'),
  ('d2000000-0000-0000-0000-00000000000a', 'c2000000-0000-0000-0000-000000000003', 'player');

insert into public.display_devices (id, campaign_id, name, auth_user_id, paired_at, expires_at, device_kind, created_by)
values ('e2000000-0000-0000-0000-000000000001', 'd2000000-0000-0000-0000-00000000000a', 'Task2A TV', 'c2000000-0000-0000-0000-000000000004', now(), now() + interval '1 day', 'paired_legacy', 'c2000000-0000-0000-0000-000000000001');

-- Switch to Player A
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"c2000000-0000-0000-0000-000000000002","role":"authenticated","is_anonymous":false}', true);

-- 1. create_full_character syncs and clamps sheet_data into top-level columns
select public.create_full_character(
  'd2000000-0000-0000-0000-00000000000a',
  'Frodo',
  'Hobbits of the Shire',
  'Fallohide',
  'Treasure Hunter',
  'Tookish Blood',
  array['Curiosity', 'Loyalty'],
  'Common',
  'ranger-dark',
  'Bearer of a quiet resolve',
  null,
  '{"abilities":{"str":10,"dex":16,"con":12,"int":14,"wis":15,"cha":16},"maxHp":11,"currentHp":9,"tempHp":2,"exhaustion":9,"shadow":3,"shadowScars":1,"shadowPath":"Dragon-sickness","shadowFlaws":["Restless"],"coins":{"g":1,"s":15,"c":-4}}'::jsonb,
  false
);

select is(
  (select
    wisdom_score || '|' || hp_max || '|' || hp_current || '|' || hp_temporary || '|' ||
    exhaustion_level || '|' || shadow_temporary || '|' || shadow_scars || '|' ||
    copper_coins || '|' || silver_pennies || '|' || gold_pieces || '|' ||
    shadow_path || '|' || is_company_member::text
   from public.characters
   where campaign_id = 'd2000000-0000-0000-0000-00000000000a' and name = 'Frodo'),
  '15|11|9|2|6|3|1|0|15|1|Dragon-sickness|false',
  'create_full_character syncs and clamps top-level stats from sheet_data'
);

-- 2. Player A fills remaining 5 character slots (total 6)
select public.create_full_character('d2000000-0000-0000-0000-00000000000a', 'Hero 2', 'Bardings', '', 'Champion');
select public.create_full_character('d2000000-0000-0000-0000-00000000000a', 'Hero 3', 'Bardings', '', 'Warden');
select public.create_full_character('d2000000-0000-0000-0000-00000000000a', 'Hero 4', 'Bardings', '', 'Captain');
select public.create_full_character('d2000000-0000-0000-0000-00000000000a', 'Hero 5', 'Bardings', '', 'Scholar');
select public.create_character('d2000000-0000-0000-0000-00000000000a', 'Hero 6', 'Bardings', 'Messenger');

select is(
  (select count(*) from public.characters where campaign_id = 'd2000000-0000-0000-0000-00000000000a' and owner_user_id = 'c2000000-0000-0000-0000-000000000002'),
  6::bigint,
  'Player A can create up to 6 characters in a campaign'
);

-- 3–4. Player A blocked from creating a 7th character via either RPC
select throws_ok(
  $$select public.create_full_character('d2000000-0000-0000-0000-00000000000a', 'Hero 7', 'Bardings', '', 'Captain')$$,
  '22023', null, '6-character cap blocks Player A 7th character via create_full_character'
);
select throws_ok(
  $$select public.create_character('d2000000-0000-0000-0000-00000000000a', 'Hero 7b', 'Bardings', 'Captain')$$,
  '22023', null, '6-character cap blocks Player A 7th character via create_character'
);

-- 5. Loremaster can create > 6 characters
select set_config('request.jwt.claims', '{"sub":"c2000000-0000-0000-0000-000000000001","role":"authenticated","is_anonymous":false}', true);
select public.create_full_character('d2000000-0000-0000-0000-00000000000a', 'LM NPC 1', 'Elves of Lindon', '', 'Scholar');
select public.create_full_character('d2000000-0000-0000-0000-00000000000a', 'LM NPC 2', 'Elves of Lindon', '', 'Scholar');
select public.create_full_character('d2000000-0000-0000-0000-00000000000a', 'LM NPC 3', 'Elves of Lindon', '', 'Scholar');
select public.create_full_character('d2000000-0000-0000-0000-00000000000a', 'LM NPC 4', 'Elves of Lindon', '', 'Scholar');
select public.create_full_character('d2000000-0000-0000-0000-00000000000a', 'LM NPC 5', 'Elves of Lindon', '', 'Scholar');
select public.create_full_character('d2000000-0000-0000-0000-00000000000a', 'LM NPC 6', 'Elves of Lindon', '', 'Scholar');
select public.create_full_character('d2000000-0000-0000-0000-00000000000a', 'LM NPC 7', 'Elves of Lindon', '', 'Scholar');

select is(
  (select count(*) from public.characters where campaign_id = 'd2000000-0000-0000-0000-00000000000a' and owner_user_id = 'c2000000-0000-0000-0000-000000000001'),
  7::bigint,
  'Loremaster is exempt from the 6-character cap'
);

-- 6. Player A saves play state via save_character_sheet
select set_config('request.jwt.claims', '{"sub":"c2000000-0000-0000-0000-000000000002","role":"authenticated","is_anonymous":false}', true);

select is(
  (select
    (hp_current || '|' || coalesce(pending_changes->>'kind', '') || '|' || coalesce(sheet_data->>'notes', ''))
   from public.save_character_sheet(
     (select id from public.characters where campaign_id = 'd2000000-0000-0000-0000-00000000000a' and name = 'Frodo'),
     '{"hp_current":6,"sheet_data":{"notes":"Wounded at Weathertop","currentHp":6},"pending_changes":{"kind":"Level up","lines":["Level: 2"]}}'::jsonb
   )),
  '6|Level up|Wounded at Weathertop',
  'Player A saves sheet_data, hp_current, and pending_changes via save_character_sheet'
);

-- 7–9. Player A cannot raise level or toggle is_company_member; app.controlled_action is reset
select throws_ok(
  $$select public.save_character_sheet(
      (select id from public.characters where campaign_id = 'd2000000-0000-0000-0000-00000000000a' and name = 'Frodo'),
      '{"level":5}'::jsonb
    )$$,
  '42501', null, 'Player A blocked from raising level via save_character_sheet'
);
select throws_ok(
  $$select public.save_character_sheet(
      (select id from public.characters where campaign_id = 'd2000000-0000-0000-0000-00000000000a' and name = 'Frodo'),
      '{"is_company_member":true}'::jsonb
    )$$,
  '42501', null, 'Player A blocked from toggling is_company_member via save_character_sheet'
);
select throws_ok(
  $$update public.characters set level = 10 where campaign_id = 'd2000000-0000-0000-0000-00000000000a' and name = 'Frodo'$$,
  '42501', null, 'Raw UPDATE on protected field remains blocked after save_character_sheet'
);

-- 10. Player B cannot save Player A's character
select set_config('request.jwt.claims', '{"sub":"c2000000-0000-0000-0000-000000000003","role":"authenticated","is_anonymous":false}', true);
select throws_ok(
  $$select public.save_character_sheet(
      (select id from public.characters where campaign_id = 'd2000000-0000-0000-0000-00000000000a' and name = 'Frodo'),
      '{"hp_current":1}'::jsonb
    )$$,
  '42501', null, 'Player B blocked from saving Player A character sheet'
);

-- 11. Loremaster updates level and clears pending_changes
select set_config('request.jwt.claims', '{"sub":"c2000000-0000-0000-0000-000000000001","role":"authenticated","is_anonymous":false}', true);
select is(
  (select
    (level || '|' || (pending_changes is null)::text)
   from public.save_character_sheet(
     (select id from public.characters where campaign_id = 'd2000000-0000-0000-0000-00000000000a' and name = 'Frodo'),
     '{"level":2,"pending_changes":null,"is_company_member":true}'::jsonb
   )),
  '2|true',
  'Loremaster can update level and clear pending_changes via save_character_sheet'
);

-- 12–14. update_fellowship_pool updates pool, clamps at 0, and logs campaign_events
select set_config('request.jwt.claims', '{"sub":"c2000000-0000-0000-0000-000000000002","role":"authenticated","is_anonymous":false}', true);
select is(
  public.update_fellowship_pool('d2000000-0000-0000-0000-00000000000a', 3, 'Session start'),
  3,
  'update_fellowship_pool adds points and returns new pool total'
);
select is(
  public.update_fellowship_pool('d2000000-0000-0000-0000-00000000000a', -10, 'Overspend clamp'),
  0,
  'update_fellowship_pool clamps fellowship_pool at 0'
);
select is(
  (select count(*) from public.campaign_events where campaign_id = 'd2000000-0000-0000-0000-00000000000a' and event_type = 'fellowship'),
  2::bigint,
  'update_fellowship_pool records fellowship rows in campaign_events'
);

-- 15. Column grant exposes fellowship_pool while keeping invite_code_hash hidden
select throws_ok(
  $$select invite_code_hash from public.campaigns where id = 'd2000000-0000-0000-0000-00000000000a'$$,
  '42501', null, 'Column grant keeps invite_code_hash hidden after adding fellowship_pool'
);

-- 16–19. campaign_events RLS hides loremaster-only events from players and TVs
select set_config('request.jwt.claims', '{"sub":"c2000000-0000-0000-0000-000000000001","role":"authenticated","is_anonymous":false}', true);
insert into public.campaign_events (campaign_id, actor_user_id, actor_name, event_type, visibility, payload)
values ('d2000000-0000-0000-0000-00000000000a', 'c2000000-0000-0000-0000-000000000001', 'Task2A LM', 'secret_note', 'loremaster', '{"msg":"Hidden ambush"}'::jsonb);

select is(
  (select count(*) from public.campaign_events where campaign_id = 'd2000000-0000-0000-0000-00000000000a'),
  3::bigint,
  'Loremaster sees both campaign and loremaster events'
);

select set_config('request.jwt.claims', '{"sub":"c2000000-0000-0000-0000-000000000002","role":"authenticated","is_anonymous":false}', true);
select is(
  (select count(*) from public.campaign_events where campaign_id = 'd2000000-0000-0000-0000-00000000000a'),
  2::bigint,
  'Player A cannot see loremaster-only campaign_events'
);

select set_config('request.jwt.claims', '{"sub":"c2000000-0000-0000-0000-000000000004","role":"authenticated","is_anonymous":true}', true);
select is(
  (select count(*) from public.campaign_events where campaign_id = 'd2000000-0000-0000-0000-00000000000a'),
  2::bigint,
  'Active TV cannot see loremaster-only campaign_events'
);

select set_config('request.jwt.claims', '{"sub":"c2000000-0000-0000-0000-000000000002","role":"authenticated","is_anonymous":false}', true);
select throws_ok(
  $$insert into public.campaign_events (campaign_id, actor_user_id, actor_name, event_type, visibility, payload)
    values ('d2000000-0000-0000-0000-00000000000a', 'c2000000-0000-0000-0000-000000000002', 'Player A', 'note', 'loremaster', '{}'::jsonb)$$,
  '42501', null, 'Player A cannot insert loremaster-visibility campaign_events'
);

-- 20. Anonymous TV cannot call update_fellowship_pool
select set_config('request.jwt.claims', '{"sub":"c2000000-0000-0000-0000-000000000004","role":"authenticated","is_anonymous":true}', true);
select throws_ok(
  $$select public.update_fellowship_pool('d2000000-0000-0000-0000-00000000000a', 1, 'TV hack')$$,
  '42501', null, 'Anonymous TV cannot update fellowship_pool'
);

select * from finish();
rollback;
