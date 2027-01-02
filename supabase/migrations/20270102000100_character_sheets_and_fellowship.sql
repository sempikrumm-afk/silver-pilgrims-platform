-- Task 2A: Character Sheet Persistence, 6-Character Cap, Fellowship Pool & Campaign Events
-- Extends public.characters with full LOTR 5E sheet JSON & pending approval patch storage,
-- adds audited SECURITY DEFINER RPCs, and adds public.campaign_events with RLS + Realtime.

-- ==================================================
-- 1. EXTEND public.characters (keep experience_points untouched for backward compatibility)
-- ==================================================
alter table public.characters
  add column if not exists subculture_label text not null default '',
  add column if not exists background_label text not null default '',
  add column if not exists standard_of_living text not null default 'Common',
  add column if not exists theme text not null default 'ranger-dark',
  add column if not exists sheet_data jsonb not null default '{}'::jsonb,
  add column if not exists pending_changes jsonb;

-- Safe JSONB -> integer helper for syncing top-level columns from sheet_data
create or replace function public.safe_jsonb_int(p_val jsonb, p_default integer)
returns integer
language plpgsql
immutable
as $$
begin
  if p_val is null or jsonb_typeof(p_val) = 'null' then
    return p_default;
  end if;
  if jsonb_typeof(p_val) = 'number' then
    return round((p_val::text)::numeric)::integer;
  end if;
  if jsonb_typeof(p_val) = 'string' and trim(p_val #>> '{}') ~ '^-?[0-9]+(\.[0-9]+)?$' then
    return round((p_val #>> '{}')::numeric)::integer;
  end if;
  return p_default;
exception when others then
  return p_default;
end;
$$;

-- ==================================================
-- 2. CHARACTER CREATION RPCS WITH 6-CHARACTER CAP
-- ==================================================

-- Update existing create_character(...) signature in place to enforce the 6-character cap
create or replace function public.create_character(
  p_campaign_id uuid,
  p_name text,
  p_heroic_culture_label text,
  p_calling_label text,
  p_distinctive_features text[] default '{}',
  p_bio_public text default '',
  p_portrait_asset_id uuid default null
)
returns public.characters
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_id uuid := gen_random_uuid();
  v_slug text;
  v_count integer;
  v_char public.characters;
begin
  if not public.is_campaign_member(p_campaign_id) then
    raise exception 'You must be a permanent member of this campaign to create a character.' using errcode = '42501';
  end if;

  -- Serialize per-member character creation to prevent race conditions against the 6-slot cap
  perform 1
  from public.campaign_members m
  where m.campaign_id = p_campaign_id
    and m.user_id = v_uid
  for update;

  if not public.is_campaign_loremaster(p_campaign_id) then
    select count(*) into v_count
    from public.characters c
    where c.campaign_id = p_campaign_id
      and c.owner_user_id = v_uid;

    if v_count >= 6 then
      raise exception 'Players can maintain at most 6 characters per campaign.' using errcode = '22023';
    end if;
  end if;

  if p_portrait_asset_id is not null and not exists (
    select 1 from public.assets a where a.campaign_id = p_campaign_id and a.id = p_portrait_asset_id
  ) then
    raise exception 'Portrait asset does not belong to this campaign.' using errcode = '23503';
  end if;

  v_slug := regexp_replace(lower(trim(p_name)), '[^a-z0-9]+', '-', 'g');
  v_slug := trim(both '-' from v_slug);
  if v_slug = '' then v_slug := 'hero'; end if;
  v_slug := v_slug || '-' || left(v_id::text, 8);

  insert into public.entities (id, campaign_id, entity_type, slug, display_name, visibility)
  values (v_id, p_campaign_id, 'character', v_slug, trim(p_name), 'campaign');

  insert into public.characters (
    id, campaign_id, entity_type, owner_user_id, name,
    heroic_culture_label, calling_label, distinctive_features,
    bio_public, portrait_asset_id
  ) values (
    v_id, p_campaign_id, 'character', v_uid, trim(p_name),
    trim(p_heroic_culture_label), trim(p_calling_label), coalesce(p_distinctive_features, '{}'),
    coalesce(p_bio_public, ''), p_portrait_asset_id
  )
  returning * into v_char;

  return v_char;
end;
$$;

-- Create a full LOTR 5E character atomically with sheet_data synced to top-level columns
create or replace function public.create_full_character(
  p_campaign_id uuid,
  p_name text,
  p_heroic_culture_label text,
  p_subculture_label text default '',
  p_calling_label text default '',
  p_background_label text default '',
  p_distinctive_features text[] default '{}',
  p_standard_of_living text default 'Common',
  p_theme text default 'ranger-dark',
  p_bio_public text default '',
  p_portrait_asset_id uuid default null,
  p_sheet_data jsonb default '{}'::jsonb,
  p_is_company_member boolean default false
)
returns public.characters
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_id uuid := gen_random_uuid();
  v_slug text;
  v_count integer;
  v_name text := trim(coalesce(p_name, ''));
  v_culture text := trim(coalesce(p_heroic_culture_label, ''));
  v_calling text := trim(coalesce(p_calling_label, ''));
  v_sheet jsonb;
  v_wis integer;
  v_hp_max integer;
  v_hp_current integer;
  v_hp_temp integer;
  v_exhaustion integer;
  v_shadow_temp integer;
  v_shadow_scars integer;
  v_copper integer;
  v_silver integer;
  v_gold integer;
  v_shadow_path text;
  v_shadow_flaws jsonb;
  v_char public.characters;
begin
  if not public.is_campaign_member(p_campaign_id) then
    raise exception 'You must be a permanent member of this campaign to create a character.' using errcode = '42501';
  end if;

  if char_length(v_name) < 1 or char_length(v_name) > 80 then
    raise exception 'Character name must be between 1 and 80 characters.' using errcode = '22023';
  end if;
  if char_length(v_culture) < 1 or char_length(v_culture) > 80 then
    raise exception 'Heroic culture label must be between 1 and 80 characters.' using errcode = '22023';
  end if;
  if char_length(v_calling) < 1 or char_length(v_calling) > 80 then
    raise exception 'Calling label must be between 1 and 80 characters.' using errcode = '22023';
  end if;

  -- Serialize per-member character creation to prevent race conditions against the 6-slot cap
  perform 1
  from public.campaign_members m
  where m.campaign_id = p_campaign_id
    and m.user_id = v_uid
  for update;

  if not public.is_campaign_loremaster(p_campaign_id) then
    select count(*) into v_count
    from public.characters c
    where c.campaign_id = p_campaign_id
      and c.owner_user_id = v_uid;

    if v_count >= 6 then
      raise exception 'Players can maintain at most 6 characters per campaign.' using errcode = '22023';
    end if;
  end if;

  if p_portrait_asset_id is not null and not exists (
    select 1 from public.assets a where a.campaign_id = p_campaign_id and a.id = p_portrait_asset_id
  ) then
    raise exception 'Portrait asset does not belong to this campaign.' using errcode = '23503';
  end if;

  v_sheet := case
    when p_sheet_data is not null and jsonb_typeof(p_sheet_data) = 'object' then p_sheet_data
    else '{}'::jsonb
  end;

  v_wis := least(30, greatest(1, public.safe_jsonb_int(v_sheet->'abilities'->'wis', 10)));
  if v_sheet ? 'maxHp' and jsonb_typeof(v_sheet->'maxHp') <> 'null' then
    v_hp_max := greatest(1, public.safe_jsonb_int(v_sheet->'maxHp', 1));
  else
    v_hp_max := null;
  end if;
  if v_sheet ? 'currentHp' and jsonb_typeof(v_sheet->'currentHp') <> 'null' then
    v_hp_current := greatest(0, public.safe_jsonb_int(v_sheet->'currentHp', coalesce(v_hp_max, 0)));
  else
    v_hp_current := v_hp_max;
  end if;
  v_hp_temp := greatest(0, public.safe_jsonb_int(v_sheet->'tempHp', 0));
  v_exhaustion := least(6, greatest(0, public.safe_jsonb_int(v_sheet->'exhaustion', 0)));
  v_shadow_temp := greatest(0, public.safe_jsonb_int(v_sheet->'shadow', 0));
  v_shadow_scars := greatest(0, public.safe_jsonb_int(v_sheet->'shadowScars', 0));
  v_copper := greatest(0, public.safe_jsonb_int(v_sheet->'coins'->'c', 0));
  v_silver := greatest(0, public.safe_jsonb_int(v_sheet->'coins'->'s', 0));
  v_gold := greatest(0, public.safe_jsonb_int(v_sheet->'coins'->'g', 0));
  v_shadow_path := coalesce(v_sheet->>'shadowPath', '');
  v_shadow_flaws := case
    when v_sheet ? 'shadowFlaws' and jsonb_typeof(v_sheet->'shadowFlaws') = 'array' then v_sheet->'shadowFlaws'
    else '[]'::jsonb
  end;

  v_slug := regexp_replace(lower(v_name), '[^a-z0-9]+', '-', 'g');
  v_slug := trim(both '-' from v_slug);
  if v_slug = '' then v_slug := 'hero'; end if;
  v_slug := v_slug || '-' || left(v_id::text, 8);

  insert into public.entities (id, campaign_id, entity_type, slug, display_name, visibility)
  values (v_id, p_campaign_id, 'character', v_slug, v_name, 'campaign');

  insert into public.characters (
    id, campaign_id, entity_type, owner_user_id, name,
    heroic_culture_label, subculture_label, calling_label, background_label,
    distinctive_features, standard_of_living, theme, bio_public, portrait_asset_id,
    wisdom_score, hp_max, hp_current, hp_temporary, exhaustion_level,
    shadow_temporary, shadow_scars, shadow_path, shadow_flaws,
    copper_coins, silver_pennies, gold_pieces,
    sheet_data, is_company_member
  ) values (
    v_id, p_campaign_id, 'character', v_uid, v_name,
    v_culture, coalesce(trim(p_subculture_label), ''), v_calling, coalesce(trim(p_background_label), ''),
    coalesce(p_distinctive_features, '{}'),
    coalesce(nullif(trim(p_standard_of_living), ''), 'Common'),
    coalesce(nullif(trim(p_theme), ''), 'ranger-dark'),
    coalesce(p_bio_public, ''), p_portrait_asset_id,
    v_wis, v_hp_max, v_hp_current, v_hp_temp, v_exhaustion,
    v_shadow_temp, v_shadow_scars, v_shadow_path, v_shadow_flaws,
    v_copper, v_silver, v_gold,
    v_sheet, coalesce(p_is_company_member, false)
  )
  returning * into v_char;

  return v_char;
end;
$$;

-- ==================================================
-- 3. AUDITED save_character_sheet RPC
-- ==================================================
create or replace function public.save_character_sheet(
  p_character_id uuid,
  p_patch jsonb
)
returns public.characters
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_char public.characters;
  v_updated public.characters;
  v_is_lm boolean;
  v_before jsonb;
  v_after jsonb;
  v_sheet_data jsonb;
  v_pending_changes jsonb;
  v_hp_max integer;
  v_hp_current integer;
  v_hp_temp integer;
  v_exhaustion integer;
  v_shadow_temp integer;
  v_shadow_scars integer;
  v_shadow_path text;
  v_shadow_flaws jsonb;
  v_copper integer;
  v_silver integer;
  v_gold integer;
  v_bio_public text;
  v_theme text;
  v_name text;
  v_distinctive_features text[];
  v_level integer;
  v_culture text;
  v_subculture text;
  v_calling text;
  v_background text;
  v_living text;
  v_status text;
  v_is_company_member boolean;
  v_wisdom_score integer;
begin
  if not public.is_permanent_user() then
    raise exception 'Only permanent user accounts can save character sheets.' using errcode = '42501';
  end if;

  if p_patch is null or jsonb_typeof(p_patch) <> 'object' then
    raise exception 'Character patch must be a JSON object.' using errcode = '22023';
  end if;

  select * into v_char
  from public.characters
  where id = p_character_id
  for update;

  if not found then
    raise exception 'Character not found.' using errcode = 'P0002';
  end if;

  v_is_lm := public.is_campaign_loremaster(v_char.campaign_id);
  if v_char.owner_user_id <> v_uid and not v_is_lm then
    raise exception 'Only the owning player or Loremaster can save this character sheet.' using errcode = '42501';
  end if;

  -- Block non-Loremasters from mutating protected identity, tenancy, progression, or LM-only fields
  if not v_is_lm then
    if (p_patch ? 'id' and (p_patch->>'id')::uuid is distinct from v_char.id)
      or (p_patch ? 'campaign_id' and (p_patch->>'campaign_id')::uuid is distinct from v_char.campaign_id)
      or (p_patch ? 'owner_user_id' and (p_patch->>'owner_user_id')::uuid is distinct from v_char.owner_user_id)
      or (p_patch ? 'experience_points' and public.safe_jsonb_int(p_patch->'experience_points', v_char.experience_points) is distinct from v_char.experience_points)
      or (p_patch ? 'level' and public.safe_jsonb_int(p_patch->'level', v_char.level) is distinct from v_char.level)
      or (p_patch ? 'status' and (p_patch->>'status') is distinct from v_char.status)
      or (p_patch ? 'is_company_member' and jsonb_typeof(p_patch->'is_company_member') = 'boolean' and (p_patch->'is_company_member')::boolean is distinct from v_char.is_company_member)
      or (p_patch ? 'heroic_culture_label' and trim(coalesce(p_patch->>'heroic_culture_label', '')) is distinct from v_char.heroic_culture_label)
      or (p_patch ? 'subculture_label' and coalesce(p_patch->>'subculture_label', '') is distinct from v_char.subculture_label)
      or (p_patch ? 'calling_label' and trim(coalesce(p_patch->>'calling_label', '')) is distinct from v_char.calling_label)
      or (p_patch ? 'background_label' and coalesce(p_patch->>'background_label', '') is distinct from v_char.background_label)
      or (p_patch ? 'standard_of_living' and coalesce(p_patch->>'standard_of_living', '') is distinct from v_char.standard_of_living)
      or (p_patch ? 'wisdom_score' and public.safe_jsonb_int(p_patch->'wisdom_score', v_char.wisdom_score) is distinct from v_char.wisdom_score)
    then
      raise exception 'Players cannot modify protected character progression or campaign fields.' using errcode = '42501';
    end if;
  end if;

  -- Player-editable play-state fields
  if p_patch ? 'sheet_data' then
    if jsonb_typeof(p_patch->'sheet_data') <> 'object' then
      raise exception 'sheet_data must be a JSON object.' using errcode = '22023';
    end if;
    v_sheet_data := p_patch->'sheet_data';
  else
    v_sheet_data := v_char.sheet_data;
  end if;

  if p_patch ? 'pending_changes' then
    if jsonb_typeof(p_patch->'pending_changes') = 'null' then
      v_pending_changes := null;
    elsif jsonb_typeof(p_patch->'pending_changes') = 'object' then
      v_pending_changes := p_patch->'pending_changes';
    else
      raise exception 'pending_changes must be a JSON object or null.' using errcode = '22023';
    end if;
  else
    v_pending_changes := v_char.pending_changes;
  end if;

  if p_patch ? 'hp_max' then
    v_hp_max := case when jsonb_typeof(p_patch->'hp_max') = 'null' then null
      else greatest(1, public.safe_jsonb_int(p_patch->'hp_max', coalesce(v_char.hp_max, 1))) end;
  else
    v_hp_max := v_char.hp_max;
  end if;

  if p_patch ? 'hp_current' then
    v_hp_current := case when jsonb_typeof(p_patch->'hp_current') = 'null' then null
      else greatest(0, public.safe_jsonb_int(p_patch->'hp_current', coalesce(v_char.hp_current, 0))) end;
  else
    v_hp_current := v_char.hp_current;
  end if;

  v_hp_temp := case when p_patch ? 'hp_temporary'
    then greatest(0, public.safe_jsonb_int(p_patch->'hp_temporary', v_char.hp_temporary))
    else v_char.hp_temporary end;
  v_exhaustion := case when p_patch ? 'exhaustion_level'
    then least(6, greatest(0, public.safe_jsonb_int(p_patch->'exhaustion_level', v_char.exhaustion_level)))
    else v_char.exhaustion_level end;
  v_shadow_temp := case when p_patch ? 'shadow_temporary'
    then greatest(0, public.safe_jsonb_int(p_patch->'shadow_temporary', v_char.shadow_temporary))
    else v_char.shadow_temporary end;
  v_shadow_scars := case when p_patch ? 'shadow_scars'
    then greatest(0, public.safe_jsonb_int(p_patch->'shadow_scars', v_char.shadow_scars))
    else v_char.shadow_scars end;
  v_shadow_path := case when p_patch ? 'shadow_path'
    then coalesce(p_patch->>'shadow_path', '')
    else v_char.shadow_path end;
  v_shadow_flaws := case when p_patch ? 'shadow_flaws' and jsonb_typeof(p_patch->'shadow_flaws') = 'array'
    then p_patch->'shadow_flaws'
    else v_char.shadow_flaws end;
  v_copper := case when p_patch ? 'copper_coins'
    then greatest(0, public.safe_jsonb_int(p_patch->'copper_coins', v_char.copper_coins))
    else v_char.copper_coins end;
  v_silver := case when p_patch ? 'silver_pennies'
    then greatest(0, public.safe_jsonb_int(p_patch->'silver_pennies', v_char.silver_pennies))
    else v_char.silver_pennies end;
  v_gold := case when p_patch ? 'gold_pieces'
    then greatest(0, public.safe_jsonb_int(p_patch->'gold_pieces', v_char.gold_pieces))
    else v_char.gold_pieces end;
  v_bio_public := case when p_patch ? 'bio_public'
    then coalesce(p_patch->>'bio_public', '')
    else v_char.bio_public end;
  v_theme := case when p_patch ? 'theme'
    then coalesce(nullif(trim(p_patch->>'theme'), ''), 'ranger-dark')
    else v_char.theme end;

  if p_patch ? 'name' then
    v_name := trim(coalesce(p_patch->>'name', ''));
    if char_length(v_name) < 1 or char_length(v_name) > 80 then
      raise exception 'Character name must be between 1 and 80 characters.' using errcode = '22023';
    end if;
  else
    v_name := v_char.name;
  end if;

  v_distinctive_features := case
    when p_patch ? 'distinctive_features' and jsonb_typeof(p_patch->'distinctive_features') = 'array'
      then array(select jsonb_array_elements_text(p_patch->'distinctive_features'))
    else v_char.distinctive_features
  end;

  -- Loremaster-only fields (milestone advancement, origin, status, roster membership, wisdom_score)
  v_level := v_char.level;
  v_culture := v_char.heroic_culture_label;
  v_subculture := v_char.subculture_label;
  v_calling := v_char.calling_label;
  v_background := v_char.background_label;
  v_living := v_char.standard_of_living;
  v_status := v_char.status;
  v_is_company_member := v_char.is_company_member;
  v_wisdom_score := v_char.wisdom_score;

  if v_is_lm then
    if p_patch ? 'level' then
      v_level := public.safe_jsonb_int(p_patch->'level', v_char.level);
      if v_level < 1 or v_level > 10 then
        raise exception 'Character level must be between 1 and 10.' using errcode = '22023';
      end if;
    end if;
    if p_patch ? 'heroic_culture_label' then
      v_culture := trim(coalesce(p_patch->>'heroic_culture_label', ''));
      if char_length(v_culture) < 1 or char_length(v_culture) > 80 then
        raise exception 'Heroic culture label must be between 1 and 80 characters.' using errcode = '22023';
      end if;
    end if;
    if p_patch ? 'subculture_label' then
      v_subculture := coalesce(trim(p_patch->>'subculture_label'), '');
    end if;
    if p_patch ? 'calling_label' then
      v_calling := trim(coalesce(p_patch->>'calling_label', ''));
      if char_length(v_calling) < 1 or char_length(v_calling) > 80 then
        raise exception 'Calling label must be between 1 and 80 characters.' using errcode = '22023';
      end if;
    end if;
    if p_patch ? 'background_label' then
      v_background := coalesce(trim(p_patch->>'background_label'), '');
    end if;
    if p_patch ? 'standard_of_living' then
      v_living := coalesce(nullif(trim(p_patch->>'standard_of_living'), ''), 'Common');
    end if;
    if p_patch ? 'status' then
      v_status := trim(coalesce(p_patch->>'status', v_char.status));
    end if;
    if p_patch ? 'is_company_member' and jsonb_typeof(p_patch->'is_company_member') = 'boolean' then
      v_is_company_member := (p_patch->'is_company_member')::boolean;
    end if;
    if p_patch ? 'wisdom_score' then
      v_wisdom_score := least(30, greatest(1, public.safe_jsonb_int(p_patch->'wisdom_score', v_char.wisdom_score)));
    end if;
  end if;

  v_before := jsonb_build_object(
    'name', v_char.name,
    'level', v_char.level,
    'status', v_char.status,
    'is_company_member', v_char.is_company_member,
    'wisdom_score', v_char.wisdom_score,
    'hp_max', v_char.hp_max,
    'hp_current', v_char.hp_current,
    'hp_temporary', v_char.hp_temporary,
    'exhaustion_level', v_char.exhaustion_level,
    'shadow_temporary', v_char.shadow_temporary,
    'shadow_scars', v_char.shadow_scars,
    'has_pending_changes', v_char.pending_changes is not null
  );

  perform set_config('app.controlled_action', 'true', true);
  update public.characters
  set
    name = v_name,
    heroic_culture_label = v_culture,
    subculture_label = v_subculture,
    calling_label = v_calling,
    background_label = v_background,
    distinctive_features = v_distinctive_features,
    standard_of_living = v_living,
    theme = v_theme,
    bio_public = v_bio_public,
    level = v_level,
    wisdom_score = v_wisdom_score,
    hp_max = v_hp_max,
    hp_current = v_hp_current,
    hp_temporary = v_hp_temp,
    exhaustion_level = v_exhaustion,
    shadow_temporary = v_shadow_temp,
    shadow_scars = v_shadow_scars,
    shadow_path = v_shadow_path,
    shadow_flaws = v_shadow_flaws,
    copper_coins = v_copper,
    silver_pennies = v_silver,
    gold_pieces = v_gold,
    sheet_data = v_sheet_data,
    pending_changes = v_pending_changes,
    status = v_status,
    is_company_member = v_is_company_member
  where id = p_character_id
  returning * into v_updated;
  perform set_config('app.controlled_action', 'false', true);

  v_after := jsonb_build_object(
    'name', v_updated.name,
    'level', v_updated.level,
    'status', v_updated.status,
    'is_company_member', v_updated.is_company_member,
    'wisdom_score', v_updated.wisdom_score,
    'hp_max', v_updated.hp_max,
    'hp_current', v_updated.hp_current,
    'hp_temporary', v_updated.hp_temporary,
    'exhaustion_level', v_updated.exhaustion_level,
    'shadow_temporary', v_updated.shadow_temporary,
    'shadow_scars', v_updated.shadow_scars,
    'has_pending_changes', v_updated.pending_changes is not null,
    'patch_keys', coalesce((select jsonb_agg(k order by k) from jsonb_object_keys(p_patch) as k), '[]'::jsonb)
  );

  insert into public.character_action_log (
    campaign_id, character_id, actor_user_id, action_type, before_state, after_state, reason
  ) values (
    v_updated.campaign_id,
    v_updated.id,
    v_uid,
    'save_character_sheet',
    v_before,
    v_after,
    case when v_is_lm then 'Loremaster sheet update' else 'Player sheet update' end
  );

  return v_updated;
end;
$$;

-- ==================================================
-- 4. FELLOWSHIP POOL & public.campaign_events
-- ==================================================
alter table public.campaigns
  add column if not exists fellowship_pool integer not null default 0
    check (fellowship_pool >= 0);

-- Re-apply column-level SELECT grant on public.campaigns (keeping secret hashes hidden)
revoke select on public.campaigns from authenticated;
grant select (
  id, slug, name, lotr_rules_version, description, invite_enabled, invite_updated_at,
  active_map_id, public_table_state, theme_config, fellowship_pool,
  table_display_enabled, table_display_token_version, table_display_rotated_at,
  created_by, created_at, updated_at
) on public.campaigns to authenticated;

create table if not exists public.campaign_events (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  actor_user_id uuid references public.profiles(id) on delete set null,
  actor_name text not null,
  event_type text not null,
  visibility text not null default 'campaign' check (visibility in ('campaign', 'loremaster')),
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_campaign_events_campaign_created
  on public.campaign_events(campaign_id, created_at desc);

alter table public.campaign_events enable row level security;
revoke all on public.campaign_events from anon;
revoke all on public.campaign_events from authenticated;
grant select, insert on public.campaign_events to authenticated;

create policy "campaign_events_select_visible_or_lm" on public.campaign_events
  for select to authenticated
  using (
    public.is_campaign_loremaster(campaign_id)
    or (visibility = 'campaign' and public.can_view_campaign_public(campaign_id))
  );

create policy "campaign_events_insert_member_or_lm" on public.campaign_events
  for insert to authenticated
  with check (
    public.is_campaign_loremaster(campaign_id)
    or (
      public.is_campaign_member(campaign_id)
      and visibility = 'campaign'
      and actor_user_id = (select auth.uid())
    )
  );

alter publication supabase_realtime add table public.campaign_events;

create or replace function public.update_fellowship_pool(
  p_campaign_id uuid,
  p_delta integer,
  p_reason text default ''
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_old_pool integer;
  v_new_pool integer;
  v_actor_name text;
begin
  if not public.is_campaign_member(p_campaign_id) then
    raise exception 'You must be a permanent member of this campaign to update the Fellowship Pool.' using errcode = '42501';
  end if;

  select c.fellowship_pool into v_old_pool
  from public.campaigns c
  where c.id = p_campaign_id
  for update;

  if not found then
    raise exception 'Campaign not found.' using errcode = 'P0002';
  end if;

  v_new_pool := greatest(0, v_old_pool + coalesce(p_delta, 0));

  update public.campaigns
  set fellowship_pool = v_new_pool
  where id = p_campaign_id;

  select coalesce(nullif(trim(p.display_name), ''), 'Traveller') into v_actor_name
  from public.profiles p
  where p.id = v_uid;

  insert into public.campaign_events (
    campaign_id, actor_user_id, actor_name, event_type, visibility, payload
  ) values (
    p_campaign_id,
    v_uid,
    coalesce(v_actor_name, 'Traveller'),
    'fellowship',
    'campaign',
    jsonb_build_object(
      'character', coalesce(v_actor_name, 'Traveller'),
      'delta', coalesce(p_delta, 0),
      'pool', v_new_pool,
      'reason', left(coalesce(p_reason, ''), 300)
    )
  );

  return v_new_pool;
end;
$$;

-- ==================================================
-- 5. TIGHTEN EXECUTE PERMISSIONS ON ALL NEW RPCS
-- ==================================================
revoke execute on function public.safe_jsonb_int(jsonb, integer) from public, anon;
revoke execute on function public.create_character(uuid, text, text, text, text[], text, uuid) from public, anon;
revoke execute on function public.create_full_character(uuid, text, text, text, text, text, text[], text, text, text, uuid, jsonb, boolean) from public, anon;
revoke execute on function public.save_character_sheet(uuid, jsonb) from public, anon;
revoke execute on function public.update_fellowship_pool(uuid, integer, text) from public, anon;

grant execute on function public.create_character(uuid, text, text, text, text[], text, uuid) to authenticated;
grant execute on function public.create_full_character(uuid, text, text, text, text, text, text[], text, text, text, uuid, jsonb, boolean) to authenticated;
grant execute on function public.save_character_sheet(uuid, jsonb) to authenticated;
grant execute on function public.update_fellowship_pool(uuid, integer, text) to authenticated;
