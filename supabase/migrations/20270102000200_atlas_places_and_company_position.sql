-- Task 3A: World Atlas Campaign Places, Private Place Notes & Live Company Position
-- Reuses existing helpers: public.set_updated_at(), public.is_campaign_loremaster(uuid),
-- public.can_view_campaign_public(uuid).

-- ==================================================
-- 1. public.atlas_places (campaign overrides + custom places; x/y remain nullable)
-- ==================================================
create table if not exists public.atlas_places (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  map_key text not null check (map_key in ('world', 'dolAmroth')),
  built_in_key text,
  name text not null check (char_length(trim(name)) between 1 and 120),
  category text not null default 'Landmark' check (char_length(trim(category)) between 1 and 80),
  location_type text,
  safe_haven_status text,
  canon_status text not null default 'campaign',
  x double precision,
  y double precision,
  hex_q integer,
  hex_r integer,
  description text not null default '',
  visibility text not null default 'campaign' check (visibility in ('campaign', 'loremaster')),
  is_hidden_built_in boolean not null default false,
  target_map text,
  reference_map_url text,
  reference_map_title text,
  google_doc_url text,
  google_doc_title text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (campaign_id, id)
);

create unique index if not exists uq_atlas_places_campaign_map_builtin
  on public.atlas_places(campaign_id, map_key, built_in_key)
  where built_in_key is not null;

create index if not exists idx_atlas_places_campaign_map
  on public.atlas_places(campaign_id, map_key);

create trigger trg_atlas_places_updated_at
  before update on public.atlas_places
  for each row execute function public.set_updated_at();

alter table public.atlas_places enable row level security;
revoke all on public.atlas_places from anon;
revoke all on public.atlas_places from authenticated;
grant select, insert, update, delete on public.atlas_places to authenticated;

create policy "atlas_places_select_visible_or_lm" on public.atlas_places
  for select to authenticated
  using (
    (visibility = 'campaign' and public.can_view_campaign_public(campaign_id))
    or public.is_campaign_loremaster(campaign_id)
  );

create policy "atlas_places_insert_lm" on public.atlas_places
  for insert to authenticated
  with check (public.is_campaign_loremaster(campaign_id));

create policy "atlas_places_update_lm" on public.atlas_places
  for update to authenticated
  using (public.is_campaign_loremaster(campaign_id))
  with check (public.is_campaign_loremaster(campaign_id));

create policy "atlas_places_delete_lm" on public.atlas_places
  for delete to authenticated
  using (public.is_campaign_loremaster(campaign_id));

-- ==================================================
-- 2. public.atlas_place_private_notes (strict Loremaster-only companion table)
-- Intentionally excluded from supabase_realtime publication.
-- ==================================================
create table if not exists public.atlas_place_private_notes (
  campaign_id uuid not null,
  place_id uuid not null,
  loremaster_notes text not null default '',
  updated_at timestamptz not null default now(),
  primary key (campaign_id, place_id),
  foreign key (campaign_id, place_id)
    references public.atlas_places(campaign_id, id) on delete cascade
);

create trigger trg_atlas_place_private_notes_updated_at
  before update on public.atlas_place_private_notes
  for each row execute function public.set_updated_at();

alter table public.atlas_place_private_notes enable row level security;
revoke all on public.atlas_place_private_notes from anon;
revoke all on public.atlas_place_private_notes from authenticated;
grant select, insert, update, delete on public.atlas_place_private_notes to authenticated;

create policy "atlas_place_private_notes_lm_only" on public.atlas_place_private_notes
  for all to authenticated
  using (public.is_campaign_loremaster(campaign_id))
  with check (public.is_campaign_loremaster(campaign_id));

-- ==================================================
-- 3. public.atlas_company_positions (live Company token position per map)
-- ==================================================
create table if not exists public.atlas_company_positions (
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  map_key text not null check (map_key in ('world', 'dolAmroth')),
  label text not null default 'The Company' check (char_length(trim(label)) between 1 and 80),
  x double precision not null,
  y double precision not null,
  hex_q integer,
  hex_r integer,
  is_visible_to_players boolean not null default true,
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now(),
  primary key (campaign_id, map_key)
);

create trigger trg_atlas_company_positions_updated_at
  before update on public.atlas_company_positions
  for each row execute function public.set_updated_at();

alter table public.atlas_company_positions enable row level security;
revoke all on public.atlas_company_positions from anon;
revoke all on public.atlas_company_positions from authenticated;
grant select, insert, update, delete on public.atlas_company_positions to authenticated;

create policy "atlas_company_positions_select_visible_or_lm" on public.atlas_company_positions
  for select to authenticated
  using (
    (is_visible_to_players = true and public.can_view_campaign_public(campaign_id))
    or public.is_campaign_loremaster(campaign_id)
  );

create policy "atlas_company_positions_insert_lm" on public.atlas_company_positions
  for insert to authenticated
  with check (public.is_campaign_loremaster(campaign_id));

create policy "atlas_company_positions_update_lm" on public.atlas_company_positions
  for update to authenticated
  using (public.is_campaign_loremaster(campaign_id))
  with check (public.is_campaign_loremaster(campaign_id));

create policy "atlas_company_positions_delete_lm" on public.atlas_company_positions
  for delete to authenticated
  using (public.is_campaign_loremaster(campaign_id));

-- ==================================================
-- 4. Realtime publication (public-scoped tables only; private notes excluded)
-- ==================================================
alter publication supabase_realtime add table public.atlas_places;
alter publication supabase_realtime add table public.atlas_company_positions;
