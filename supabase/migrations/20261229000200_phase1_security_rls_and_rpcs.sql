-- Phase 1 Security: Helper Functions, Strict RLS Policies, Field-Guard Trigger & Controlled-Action RPCs
-- Explicitly distinguishes permanent authenticated users (is_anonymous = false)
-- from paired anonymous Table Display devices (is_anonymous = true bound in display_devices).

-- ==================================================
-- 1. ROLE & MEMBERSHIP HELPERS (SECURITY DEFINER)
-- ==================================================
create or replace function public.is_permanent_user()
returns boolean
language sql
stable
as $$
  select
    (select auth.uid()) is not null
    and coalesce(((select auth.jwt())->>'is_anonymous')::boolean, false) = false;
$$;

create or replace function public.is_campaign_member(p_campaign_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    public.is_permanent_user()
    and exists (
      select 1
      from public.campaign_members m
      where m.campaign_id = p_campaign_id
        and m.user_id = (select auth.uid())
    );
$$;

create or replace function public.is_campaign_loremaster(p_campaign_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    public.is_permanent_user()
    and exists (
      select 1
      from public.campaign_members m
      where m.campaign_id = p_campaign_id
        and m.user_id = (select auth.uid())
        and m.role in ('owner', 'loremaster')
    );
$$;

create or replace function public.is_active_display_device(p_campaign_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    (select auth.uid()) is not null
    and coalesce(((select auth.jwt())->>'is_anonymous')::boolean, false) = true
    and exists (
      select 1
      from public.display_devices d
      where d.campaign_id = p_campaign_id
        and d.auth_user_id = (select auth.uid())
        and d.revoked_at is null
        and d.expires_at > now()
    );
$$;

create or replace function public.can_view_campaign_public(p_campaign_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_campaign_member(p_campaign_id) or public.is_active_display_device(p_campaign_id);
$$;

-- ==================================================
-- 2. ENABLE ROW LEVEL SECURITY ON EVERY PUBLIC TABLE
-- ==================================================
alter table public.profiles enable row level security;
alter table public.campaigns enable row level security;
alter table public.campaign_private_state enable row level security;
alter table public.campaign_members enable row level security;
alter table public.display_devices enable row level security;
alter table public.assets enable row level security;
alter table public.maps enable row level security;
alter table public.map_private_notes enable row level security;
alter table public.entities enable row level security;
alter table public.entity_links enable row level security;
alter table public.phase1_option_catalog enable row level security;
alter table public.characters enable row level security;
alter table public.character_private_notes enable row level security;
alter table public.character_action_log enable row level security;
alter table public.map_tokens enable row level security;

-- Lock down profiles
create policy "profiles_select_self_or_shared_campaign" on public.profiles
  for select to authenticated
  using (
    public.is_permanent_user()
    and (
      id = (select auth.uid())
      or exists (
        select 1
        from public.campaign_members m1
        join public.campaign_members m2 on m1.campaign_id = m2.campaign_id
        where m1.user_id = (select auth.uid()) and m2.user_id = profiles.id
      )
    )
  );
create policy "profiles_update_self" on public.profiles
  for update to authenticated
  using (public.is_permanent_user() and id = (select auth.uid()))
  with check (public.is_permanent_user() and id = (select auth.uid()));

-- Campaigns (invite_code_hash excluded from non-LM reads via column grants below)
revoke all on public.campaigns from anon;
revoke select on public.campaigns from authenticated;
grant select (
  id, slug, name, lotr_rules_version, description, invite_enabled,
  active_map_id, public_table_state, theme_config, created_by, created_at, updated_at
) on public.campaigns to authenticated;
grant update (name, description, invite_enabled, active_map_id, public_table_state, theme_config)
  on public.campaigns to authenticated;

create policy "campaigns_select_members_or_tv" on public.campaigns
  for select to authenticated
  using (public.can_view_campaign_public(id));
create policy "campaigns_update_lm" on public.campaigns
  for update to authenticated
  using (public.is_campaign_loremaster(id))
  with check (public.is_campaign_loremaster(id));

-- Strict Loremaster-only private campaign state
create policy "campaign_private_state_lm_only" on public.campaign_private_state
  for all to authenticated
  using (public.is_campaign_loremaster(campaign_id))
  with check (public.is_campaign_loremaster(campaign_id));

-- Campaign members (managed via RPC / Edge Functions for inserts; LM can read/update/remove)
create policy "campaign_members_select_members" on public.campaign_members
  for select to authenticated
  using (public.is_campaign_member(campaign_id));
create policy "campaign_members_delete_lm" on public.campaign_members
  for delete to authenticated
  using (public.is_campaign_loremaster(campaign_id) and role <> 'owner');

-- Display devices (LM reads/lists; mutations via Edge Functions; TV can read ONLY its own active status row via safe RPC/select)
revoke all on public.display_devices from anon;
revoke select on public.display_devices from authenticated;
grant select (
  id, campaign_id, name, auth_user_id, pairing_expires_at,
  paired_at, expires_at, revoked_at, last_seen_at, created_by, created_at
) on public.display_devices to authenticated;
create policy "display_devices_select_lm" on public.display_devices
  for select to authenticated
  using (public.is_campaign_loremaster(campaign_id));
create policy "display_devices_select_self_tv" on public.display_devices
  for select to authenticated
  using (
    coalesce(((select auth.jwt())->>'is_anonymous')::boolean, false) = true
    and auth_user_id = (select auth.uid())
    and revoked_at is null
    and expires_at > now()
  );

-- Assets
create policy "assets_select_public_or_lm" on public.assets
  for select to authenticated
  using (
    (visibility = 'campaign' and public.can_view_campaign_public(campaign_id))
    or public.is_campaign_loremaster(campaign_id)
  );
create policy "assets_insert_member_portrait_or_lm" on public.assets
  for insert to authenticated
  with check (
    public.is_campaign_loremaster(campaign_id)
    or (
      public.is_campaign_member(campaign_id)
      and visibility = 'campaign'
      and storage_path like ('campaigns/' || campaign_id::text || '/campaign/portraits/' || (select auth.uid())::text || '/%')
    )
  );
create policy "assets_delete_lm_or_own_portrait" on public.assets
  for delete to authenticated
  using (
    public.is_campaign_loremaster(campaign_id)
    or (public.is_campaign_member(campaign_id) and created_by = (select auth.uid()))
  );

-- Maps & private notes
create policy "maps_select_public_or_lm" on public.maps
  for select to authenticated
  using (
    (visibility = 'campaign' and public.can_view_campaign_public(campaign_id))
    or public.is_campaign_loremaster(campaign_id)
  );
create policy "maps_write_lm" on public.maps
  for all to authenticated
  using (public.is_campaign_loremaster(campaign_id))
  with check (public.is_campaign_loremaster(campaign_id));

create policy "map_private_notes_lm_only" on public.map_private_notes
  for all to authenticated
  using (public.is_campaign_loremaster(campaign_id))
  with check (public.is_campaign_loremaster(campaign_id));

-- Entities & entity links
create policy "entities_select_public_or_lm" on public.entities
  for select to authenticated
  using (
    (visibility = 'campaign' and public.can_view_campaign_public(campaign_id))
    or public.is_campaign_loremaster(campaign_id)
  );
create policy "entities_write_lm" on public.entities
  for update to authenticated
  using (public.is_campaign_loremaster(campaign_id))
  with check (public.is_campaign_loremaster(campaign_id));
create policy "entities_delete_lm" on public.entities
  for delete to authenticated
  using (public.is_campaign_loremaster(campaign_id));

create policy "entity_links_select_public_or_lm" on public.entity_links
  for select to authenticated
  using (
    (visibility = 'campaign' and public.can_view_campaign_public(campaign_id))
    or public.is_campaign_loremaster(campaign_id)
  );
create policy "entity_links_write_lm" on public.entity_links
  for all to authenticated
  using (public.is_campaign_loremaster(campaign_id))
  with check (public.is_campaign_loremaster(campaign_id));

-- Minimal Phase 1 option catalogue (readable by permanent authenticated users)
create policy "option_catalog_select" on public.phase1_option_catalog
  for select to authenticated
  using (is_enabled = true and public.is_permanent_user());

-- Characters (public roster readable by members & active TV; players edit ONLY own row subject to field guard)
create policy "characters_select_members_or_tv" on public.characters
  for select to authenticated
  using (
    public.is_campaign_loremaster(campaign_id)
    or (
      public.can_view_campaign_public(campaign_id)
      and exists (
        select 1 from public.entities e
        where e.campaign_id = characters.campaign_id
          and e.id = characters.id
          and e.visibility = 'campaign'
      )
    )
  );

create policy "characters_update_owner_or_lm" on public.characters
  for update to authenticated
  using (
    public.is_campaign_loremaster(campaign_id)
    or (public.is_campaign_member(campaign_id) and owner_user_id = (select auth.uid()))
  )
  with check (
    public.is_campaign_loremaster(campaign_id)
    or (public.is_campaign_member(campaign_id) and owner_user_id = (select auth.uid()))
  );

create policy "characters_delete_lm" on public.characters
  for delete to authenticated
  using (public.is_campaign_loremaster(campaign_id));

-- Strict private character notes
create policy "character_private_notes_lm_only" on public.character_private_notes
  for all to authenticated
  using (public.is_campaign_loremaster(campaign_id))
  with check (public.is_campaign_loremaster(campaign_id));

-- Character action audit log (read own or LM; writes ONLY via SECURITY DEFINER RPCs)
create policy "character_action_log_select" on public.character_action_log
  for select to authenticated
  using (
    public.is_campaign_loremaster(campaign_id)
    or (public.is_campaign_member(campaign_id) and actor_user_id = (select auth.uid()))
  );

-- Map tokens (hidden tokens invisible to players & TVs)
create policy "map_tokens_select_visible_or_lm" on public.map_tokens
  for select to authenticated
  using (
    public.is_campaign_loremaster(campaign_id)
    or (is_visible_to_players = true and public.can_view_campaign_public(campaign_id))
  );
create policy "map_tokens_write_lm" on public.map_tokens
  for all to authenticated
  using (public.is_campaign_loremaster(campaign_id))
  with check (public.is_campaign_loremaster(campaign_id));

-- ==================================================
-- 3. FIELD-GUARD TRIGGER ON public.characters
-- Prevents players from directly modifying protected/derived LOTR 5E columns.
-- Controlled actions (e.g. spending Inspiration) bypass via transaction-local flag set ONLY inside audited RPCs.
-- ==================================================
create or replace function public.guard_character_protected_fields()
returns trigger
language plpgsql
as $$
begin
  -- Authorized SECURITY DEFINER RPCs set app.controlled_action = 'true' locally within the tx.
  if current_setting('app.controlled_action', true) = 'true' then
    return new;
  end if;

  if public.is_campaign_loremaster(new.campaign_id) then
    return new;
  end if;

  if new.id is distinct from old.id
    or new.campaign_id is distinct from old.campaign_id
    or new.entity_type is distinct from old.entity_type
    or new.owner_user_id is distinct from old.owner_user_id
    or new.is_company_member is distinct from old.is_company_member
    or new.status is distinct from old.status
    or new.level is distinct from old.level
    or new.experience_points is distinct from old.experience_points
    or new.wisdom_score is distinct from old.wisdom_score
    or new.inspiration is distinct from old.inspiration
    or new.exhaustion_level is distinct from old.exhaustion_level
    or new.shadow_temporary is distinct from old.shadow_temporary
    or new.shadow_scars is distinct from old.shadow_scars
    or new.shadow_path_step is distinct from old.shadow_path_step
    or new.shadow_flaws is distinct from old.shadow_flaws
    or new.fellowship_points is distinct from old.fellowship_points
    or new.waive_role_penalty is distinct from old.waive_role_penalty
    or new.hp_current is distinct from old.hp_current
  then
    raise exception 'Players cannot directly modify protected or derived character fields. Use an authorized campaign action.'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

create trigger trg_guard_character_protected_fields
  before update on public.characters
  for each row execute function public.guard_character_protected_fields();

-- Keep entity display_name synced when a character is renamed
create or replace function public.sync_character_entity_name()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.name is distinct from old.name then
    update public.entities
    set display_name = new.name, updated_at = now()
    where campaign_id = new.campaign_id and id = new.id;
  end if;
  return new;
end;
$$;

create trigger trg_sync_character_entity_name
  after update of name on public.characters
  for each row execute function public.sync_character_entity_name();

-- ==================================================
-- 4. CONTROLLED-ACTION & WORKFLOW RPCS
-- ==================================================

-- Create a new campaign atomically (permanent users only)
create or replace function public.create_campaign(
  p_name text,
  p_slug text,
  p_description text default ''
)
returns public.campaigns
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_campaign public.campaigns;
begin
  if not public.is_permanent_user() then
    raise exception 'Only permanent user accounts can create campaigns.' using errcode = '42501';
  end if;

  insert into public.campaigns (name, slug, description, created_by, lotr_rules_version)
  values (trim(p_name), lower(trim(p_slug)), coalesce(p_description, ''), v_uid, '1.0.0')
  returning * into v_campaign;

  insert into public.campaign_members (campaign_id, user_id, role)
  values (v_campaign.id, v_uid, 'owner');

  insert into public.campaign_private_state (campaign_id)
  values (v_campaign.id);

  return v_campaign;
end;
$$;

-- Rotate / set campaign invite code (Loremaster only; stores SHA-256 hash only)
create or replace function public.set_campaign_invite_code(
  p_campaign_id uuid,
  p_code text,
  p_enabled boolean default true
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_campaign_loremaster(p_campaign_id) then
    raise exception 'Only a Loremaster can manage invite codes.' using errcode = '42501';
  end if;
  if p_enabled and char_length(trim(coalesce(p_code, ''))) < 6 then
    raise exception 'Invite code must be at least 6 characters.' using errcode = '22023';
  end if;
  update public.campaigns
  set
    invite_code_hash = case when p_enabled then encode(extensions.digest(upper(trim(p_code)), 'sha256'), 'hex') else null end,
    invite_enabled = p_enabled
  where id = p_campaign_id;
end;
$$;

-- Create a minimal LOTR 5E character atomically (entities + characters)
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
  v_char public.characters;
begin
  if not public.is_campaign_member(p_campaign_id) then
    raise exception 'You must be a permanent member of this campaign to create a character.' using errcode = '42501';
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

-- Controlled Player Action: Spend 1 Inspiration atomically & audit
create or replace function public.action_spend_inspiration(
  p_character_id uuid,
  p_reason text default ''
)
returns public.characters
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_char public.characters;
  v_before jsonb;
  v_after jsonb;
begin
  if not public.is_permanent_user() then
    raise exception 'Only permanent user accounts can perform character actions.' using errcode = '42501';
  end if;

  select * into v_char
  from public.characters
  where id = p_character_id
  for update;

  if not found then
    raise exception 'Character not found.' using errcode = 'P0002';
  end if;

  if v_char.owner_user_id <> v_uid and not public.is_campaign_loremaster(v_char.campaign_id) then
    raise exception 'Only the owning player or Loremaster can spend Inspiration.' using errcode = '42501';
  end if;

  if v_char.inspiration < 1 then
    raise exception 'This character has no Inspiration to spend.' using errcode = '22023';
  end if;

  v_before := jsonb_build_object('inspiration', v_char.inspiration);

  perform set_config('app.controlled_action', 'true', true);
  update public.characters
  set inspiration = inspiration - 1
  where id = p_character_id
  returning * into v_char;

  v_after := jsonb_build_object('inspiration', v_char.inspiration);

  insert into public.character_action_log (campaign_id, character_id, actor_user_id, action_type, before_state, after_state, reason)
  values (v_char.campaign_id, v_char.id, v_uid, 'spend_inspiration', v_before, v_after, left(coalesce(p_reason, ''), 300));

  return v_char;
end;
$$;

-- Tighten EXECUTE permissions
revoke execute on function public.create_campaign(text, text, text) from public, anon;
revoke execute on function public.set_campaign_invite_code(uuid, text, boolean) from public, anon;
revoke execute on function public.create_character(uuid, text, text, text, text[], text, uuid) from public, anon;
revoke execute on function public.action_spend_inspiration(uuid, text) from public, anon;

grant execute on function public.create_campaign(text, text, text) to authenticated;
grant execute on function public.set_campaign_invite_code(uuid, text, boolean) to authenticated;
grant execute on function public.create_character(uuid, text, text, text, text[], text, uuid) to authenticated;
grant execute on function public.action_spend_inspiration(uuid, text) to authenticated;
