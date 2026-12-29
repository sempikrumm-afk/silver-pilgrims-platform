-- Phase 1 Core Schema: Adventures of the Silver Pilgrims Platform
-- Exclusive ruleset: The Lord of the Rings Roleplaying 5E (Free League)
-- Multi-campaign tenancy with composite campaign-scoped foreign keys and strict entity subtype locks.

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

-- Shared updated_at trigger helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Allowlist validator for campaigns.public_table_state (never allow private GM keys)
create or replace function public.is_valid_public_table_state(state jsonb)
returns boolean
language sql
immutable
as $$
  select
    state is not null
    and jsonb_typeof(state) = 'object'
    and not exists (
      select 1
      from jsonb_object_keys(state) as k
      where k not in (
        'activeMapId',
        'showCompanySeal',
        'showGridOverlay',
        'revealedSceneTitle',
        'revealedSceneBody',
        'publicMusicLabel',
        'publicMusicUrl'
      )
    );
$$;

-- 1. User profiles (permanent authenticated accounts only; anonymous TV devices excluded)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Anonymous paired display devices must never create permanent user profiles.
  if coalesce(new.is_anonymous, false) then
    return new;
  end if;
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data->>'display_name'), ''), split_part(coalesce(new.email, 'Hero'), '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- 2. Campaigns (multi-campaign tenant root; single LOTR 5E ruleset, versioned)
create table public.campaigns (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  name text not null check (char_length(trim(name)) between 1 and 120),
  lotr_rules_version text not null default '1.0.0',
  description text not null default '',
  invite_code_hash text,
  invite_enabled boolean not null default false,
  active_map_id uuid,
  public_table_state jsonb not null default '{}'::jsonb
    check (public.is_valid_public_table_state(public_table_state)),
  theme_config jsonb not null default '{}'::jsonb,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_campaigns_updated_at
  before update on public.campaigns
  for each row execute function public.set_updated_at();

-- Strict private companion state for Loremaster-only UI/draft/event/encounter data
create table public.campaign_private_state (
  campaign_id uuid primary key references public.campaigns(id) on delete cascade,
  loremaster_ui_state jsonb not null default '{}'::jsonb,
  draft_scene_id uuid,
  pending_event_gm_state jsonb not null default '{}'::jsonb,
  active_encounter_gm_state jsonb not null default '{}'::jsonb,
  gm_notes text not null default '',
  updated_at timestamptz not null default now()
);
create trigger trg_campaign_private_state_updated_at
  before update on public.campaign_private_state
  for each row execute function public.set_updated_at();

-- 3. Campaign memberships (permanent users only)
create table public.campaign_members (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('owner', 'loremaster', 'player', 'viewer')),
  joined_at timestamptz not null default now(),
  unique (campaign_id, user_id),
  unique (campaign_id, id)
);
create index idx_campaign_members_user on public.campaign_members(user_id);

-- 4. Paired TV / Table Display devices (bound to anonymous auth users)
create table public.display_devices (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 80),
  auth_user_id uuid unique references auth.users(id) on delete set null,
  pairing_code_hash text,
  pairing_expires_at timestamptz,
  paired_at timestamptz,
  expires_at timestamptz,
  revoked_at timestamptz,
  last_seen_at timestamptz,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  unique (campaign_id, id)
);
create index idx_display_devices_auth_user on public.display_devices(auth_user_id) where auth_user_id is not null;

-- 5. Storage assets registry (campaign-scoped)
create table public.assets (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  bucket text not null default 'campaign-assets',
  storage_path text not null unique,
  mime_type text not null check (mime_type in ('image/png', 'image/jpeg', 'image/webp')),
  byte_size bigint not null check (byte_size > 0 and byte_size <= 20971520),
  width_px integer check (width_px is null or width_px > 0),
  height_px integer check (height_px is null or height_px > 0),
  visibility text not null default 'campaign' check (visibility in ('campaign', 'loremaster')),
  original_filename text not null default '',
  checksum_sha256 text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (campaign_id, id)
);

-- 6. Unified maps registry + private notes
create table public.maps (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  slug text not null,
  title text not null check (char_length(trim(title)) between 1 and 120),
  subtitle text not null default '',
  intro text not null default '',
  image_asset_id uuid not null,
  parent_map_id uuid,
  map_type text not null default 'world'
    check (map_type in ('world', 'regional', 'settlement', 'dungeon', 'tactical')),
  grid_config jsonb,
  visibility text not null default 'campaign' check (visibility in ('campaign', 'loremaster')),
  sort_order integer not null default 0,
  legacy_key text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (campaign_id, id),
  unique (campaign_id, slug),
  foreign key (campaign_id, image_asset_id) references public.assets(campaign_id, id) on delete restrict,
  foreign key (campaign_id, parent_map_id) references public.maps(campaign_id, id) on delete set null (parent_map_id)
);
create trigger trg_maps_updated_at
  before update on public.maps
  for each row execute function public.set_updated_at();

alter table public.campaigns
  add constraint fk_campaigns_active_map
  foreign key (id, active_map_id) references public.maps(campaign_id, id)
  on delete set null (active_map_id);

create table public.map_private_notes (
  campaign_id uuid not null,
  map_id uuid not null,
  loremaster_notes text not null default '',
  updated_at timestamptz not null default now(),
  primary key (campaign_id, map_id),
  foreign key (campaign_id, map_id) references public.maps(campaign_id, id) on delete cascade
);

-- 7. Shared authoritative entity registry (enforces subtype agreement via composite FK)
create table public.entities (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  entity_type text not null check (entity_type in (
    'character', 'npc', 'location', 'adversary', 'event', 'faction', 'quest', 'handout'
  )),
  slug text not null,
  display_name text not null check (char_length(trim(display_name)) between 1 and 120),
  visibility text not null default 'campaign' check (visibility in ('campaign', 'loremaster')),
  tags text[] not null default '{}',
  legacy_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (campaign_id, id),
  unique (campaign_id, id, entity_type)
);
create trigger trg_entities_updated_at
  before update on public.entities
  for each row execute function public.set_updated_at();

create table public.entity_links (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  from_entity_id uuid not null,
  to_entity_id uuid not null,
  relation_type text not null check (char_length(trim(relation_type)) between 1 and 60),
  visibility text not null default 'campaign' check (visibility in ('campaign', 'loremaster')),
  notes_public text not null default '',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  check (from_entity_id <> to_entity_id),
  foreign key (campaign_id, from_entity_id) references public.entities(campaign_id, id) on delete cascade,
  foreign key (campaign_id, to_entity_id) references public.entities(campaign_id, id) on delete cascade
);

-- 8. Approved minimal Phase 1 option catalogue (names/labels only; zero copyrighted prose)
-- Replaced/expanded by curated `library_entries` in Phase 2.
create table public.phase1_option_catalog (
  id uuid primary key default gen_random_uuid(),
  option_type text not null check (option_type in ('heroic_culture', 'calling', 'distinctive_feature')),
  code text not null unique,
  label text not null,
  source_origin text not null check (source_origin in ('official_reference', 'campaign_original', 'adapted_supplementary')),
  source_citation text not null default '',
  is_enabled boolean not null default true,
  sort_order integer not null default 0
);

-- 9. LOTR Roleplaying 5E Characters (subtype locked to entity_type = 'character')
-- Full sheet UI arrives in Phase 2; schema captures core LOTR 5E invariants from day one.
create table public.characters (
  id uuid primary key,
  campaign_id uuid not null,
  entity_type text not null default 'character' check (entity_type = 'character'),
  owner_user_id uuid not null references public.profiles(id) on delete restrict,
  name text not null check (char_length(trim(name)) between 1 and 80),
  heroic_culture_label text not null check (char_length(trim(heroic_culture_label)) between 1 and 80),
  calling_label text not null check (char_length(trim(calling_label)) between 1 and 80),
  distinctive_features text[] not null default '{}',
  portrait_asset_id uuid,
  bio_public text not null default '',
  -- Core LOTR 5E progression & stats (complete creator/sheet arrives Phase 2)
  level integer not null default 1 check (level between 1 and 10),
  experience_points integer not null default 0 check (experience_points >= 0),
  wisdom_score integer not null default 10 check (wisdom_score between 1 and 30),
  -- Official resources & conditions (Exhaustion distinct from Journey Fatigue Saving Throws)
  inspiration integer not null default 0 check (inspiration >= 0),
  exhaustion_level integer not null default 0 check (exhaustion_level between 0 and 6),
  -- Shadow (no duplicate shadow_permanent column; Shadow Scars count toward total Shadow)
  shadow_temporary integer not null default 0 check (shadow_temporary >= 0),
  shadow_scars integer not null default 0 check (shadow_scars >= 0),
  total_shadow integer generated always as (least(wisdom_score, shadow_temporary + shadow_scars)) stored,
  shadow_path text not null default '',
  shadow_path_step integer not null default 0 check (shadow_path_step between 0 and 4),
  shadow_flaws jsonb not null default '[]'::jsonb,
  -- Fellowship, Heir & Patrons (no fellowship_focus)
  fellowship_points integer not null default 0 check (fellowship_points >= 0),
  heir_name text not null default '',
  heir_investment text not null default '',
  heir_notes text not null default '',
  -- Official character sheet wealth (standard_of_living / treasure_rating reserved as optional unverified extensions)
  copper_coins integer not null default 0 check (copper_coins >= 0),
  silver_pennies integer not null default 0 check (silver_pennies >= 0),
  gold_pieces integer not null default 0 check (gold_pieces >= 0),
  -- Vitals & status
  hp_max integer check (hp_max is null or hp_max > 0),
  hp_current integer check (hp_current is null or hp_current >= 0),
  hp_temporary integer not null default 0 check (hp_temporary >= 0),
  waive_role_penalty boolean not null default false,
  status text not null default 'active' check (status in ('active', 'inactive', 'retired', 'fallen')),
  is_company_member boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (campaign_id, id),
  foreign key (campaign_id, id, entity_type)
    references public.entities(campaign_id, id, entity_type) on delete cascade,
  foreign key (campaign_id, portrait_asset_id)
    references public.assets(campaign_id, id) on delete set null (portrait_asset_id)
);
create trigger trg_characters_updated_at
  before update on public.characters
  for each row execute function public.set_updated_at();

-- Derived conditions view (read-only; Miserable threshold flagged provisional until Core Book Ch. 8 check)
create view public.characters_with_conditions
with (security_invoker = true) as
select
  c.*,
  (c.total_shadow >= c.wisdom_score) as is_anguished,
  (c.total_shadow >= ceil(c.wisdom_score::numeric / 2.0)::integer) as is_miserable
from public.characters c;

create table public.character_private_notes (
  campaign_id uuid not null,
  character_id uuid not null,
  loremaster_notes text not null default '',
  updated_at timestamptz not null default now(),
  primary key (campaign_id, character_id),
  foreign key (campaign_id, character_id) references public.characters(campaign_id, id) on delete cascade
);
create trigger trg_character_private_notes_updated_at
  before update on public.character_private_notes
  for each row execute function public.set_updated_at();

create table public.character_action_log (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null,
  character_id uuid not null,
  actor_user_id uuid not null references public.profiles(id),
  action_type text not null,
  before_state jsonb not null,
  after_state jsonb not null,
  reason text not null default '',
  created_at timestamptz not null default now(),
  foreign key (campaign_id, character_id) references public.characters(campaign_id, id) on delete cascade
);
create index idx_character_action_log_char on public.character_action_log(campaign_id, character_id, created_at desc);

-- 10. Normalized, tactical-ready map tokens (portrait tokens + optional Company seal)
create table public.map_tokens (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  map_id uuid not null,
  entity_id uuid,
  token_type text not null check (token_type in ('company', 'character', 'npc', 'adversary', 'marker')),
  label text not null check (char_length(trim(label)) between 1 and 80),
  icon_asset_id uuid,
  norm_x double precision not null check (norm_x >= 0 and norm_x <= 1),
  norm_y double precision not null check (norm_y >= 0 and norm_y <= 1),
  hex_q integer,
  hex_r integer,
  layer text not null default 'party' check (layer in ('world', 'party', 'actors', 'gm')),
  size_units numeric not null default 1 check (size_units > 0 and size_units <= 10),
  facing_deg numeric check (facing_deg is null or (facing_deg >= 0 and facing_deg < 360)),
  elevation numeric,
  encounter_id uuid,
  status_markers jsonb not null default '[]'::jsonb,
  is_visible_to_players boolean not null default true,
  z_index integer not null default 0,
  style jsonb not null default '{}'::jsonb,
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (campaign_id, id),
  foreign key (campaign_id, map_id) references public.maps(campaign_id, id) on delete cascade,
  foreign key (campaign_id, entity_id) references public.entities(campaign_id, id) on delete cascade,
  foreign key (campaign_id, icon_asset_id) references public.assets(campaign_id, id) on delete set null (icon_asset_id)
);
create index idx_map_tokens_map on public.map_tokens(campaign_id, map_id);
create trigger trg_map_tokens_updated_at
  before update on public.map_tokens
  for each row execute function public.set_updated_at();
