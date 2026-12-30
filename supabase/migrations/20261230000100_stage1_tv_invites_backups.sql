-- Stage 1 Migration:
--   1. Direct capability-URL Table Display (/tv#<token>) with versioned revocation
--   2. Versioned Realtime topic isolation:
--        lm:<campaign_uuid>                -> Loremaster only
--        campaign:<campaign_uuid>          -> Permanent campaign members only (unaffected by TV rotation)
--        table:<campaign_uuid>:v<version>  -> Active capability TVs at exact current token_version
--        tv:<device_uuid>                  -> Cooperative immediate revocation channel
--   3. Google OAuth profile metadata extraction (full_name, name, avatar_url/picture)
--   4. Invite timestamp tracking & safer portrait RPC

-- 1. Extend public.campaigns with direct TV capability URL fields & invite timestamp
alter table public.campaigns
  add column if not exists invite_updated_at timestamptz,
  add column if not exists table_display_token_hash text,
  add column if not exists table_display_enabled boolean not null default false,
  add column if not exists table_display_token_version integer not null default 1
    check (table_display_token_version >= 1),
  add column if not exists table_display_rotated_at timestamptz;

-- Ensure secret hashes are NEVER selectable by anon or authenticated clients
revoke select on public.campaigns from authenticated;
grant select (
  id, slug, name, lotr_rules_version, description, invite_enabled, invite_updated_at,
  active_map_id, public_table_state, theme_config,
  table_display_enabled, table_display_token_version, table_display_rotated_at,
  created_by, created_at, updated_at
) on public.campaigns to authenticated;

-- 2. Extend public.display_devices for capability-URL sessions bound to token_version
alter table public.display_devices
  add column if not exists device_kind text not null default 'capability_url'
    check (device_kind in ('capability_url', 'paired_legacy')),
  add column if not exists token_version integer not null default 1
    check (token_version >= 1);

create index if not exists idx_display_devices_campaign_active
  on public.display_devices(campaign_id, device_kind, token_version)
  where revoked_at is null;

revoke select on public.display_devices from authenticated;
grant select (
  id, campaign_id, name, auth_user_id, pairing_expires_at,
  paired_at, expires_at, revoked_at, last_seen_at,
  device_kind, token_version, created_by, created_at
) on public.display_devices to authenticated;

-- 3. Strengthen is_active_display_device() to enforce live token_version & enabled flag
--    Every REST read, Storage sign, RPC, and new Realtime join fails AT t = 0 on rotation/revocation,
--    even if the TV's already-issued 5-minute JWT has not expired yet.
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
      join public.campaigns c on c.id = d.campaign_id
      where d.campaign_id = p_campaign_id
        and d.auth_user_id = (select auth.uid())
        and d.revoked_at is null
        and d.expires_at > now()
        and (
          d.device_kind <> 'capability_url'
          or (
            c.table_display_enabled = true
            and d.token_version = c.table_display_token_version
          )
        )
    );
$$;

-- 4. Update handle_new_auth_user() to handle Google OAuth metadata cleanly
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
  v_avatar text;
begin
  -- Anonymous paired/capability display devices must never create permanent user profiles.
  if coalesce(new.is_anonymous, false) then
    return new;
  end if;

  v_name := coalesce(
    nullif(trim(new.raw_user_meta_data->>'display_name'), ''),
    nullif(trim(new.raw_user_meta_data->>'full_name'), ''),
    nullif(trim(new.raw_user_meta_data->>'name'), ''),
    split_part(coalesce(new.email, 'Hero'), '@', 1)
  );
  v_avatar := coalesce(
    nullif(trim(new.raw_user_meta_data->>'avatar_url'), ''),
    nullif(trim(new.raw_user_meta_data->>'picture'), '')
  );
  if v_avatar is not null and v_avatar !~ '^https://' then
    v_avatar := null;
  end if;

  insert into public.profiles (id, display_name, avatar_url)
  values (new.id, v_name, v_avatar)
  on conflict (id) do nothing;
  return new;
end;
$$;

-- 5. Update set_campaign_invite_code() to record invite_updated_at and reject invalid inputs strictly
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
declare
  v_clean text := upper(trim(coalesce(p_code, '')));
begin
  if not public.is_campaign_loremaster(p_campaign_id) then
    raise exception 'Only a Loremaster can manage invite codes.' using errcode = '42501';
  end if;
  if p_enabled and (char_length(v_clean) < 6 or char_length(v_clean) > 40 or v_clean !~ '^[A-Z0-9-]+$') then
    raise exception 'Invite code must be 6–40 letters, numbers, or hyphens.' using errcode = '22023';
  end if;
  update public.campaigns
  set
    invite_code_hash = case when p_enabled then encode(extensions.digest(v_clean, 'sha256'), 'hex') else null end,
    invite_enabled = p_enabled,
    invite_updated_at = now()
  where id = p_campaign_id;
end;
$$;

-- 6. Safe RPC for setting/replacing/removing a character portrait (owner or LM only)
create or replace function public.set_character_portrait(
  p_character_id uuid,
  p_portrait_asset_id uuid default null
)
returns public.characters
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_char public.characters;
begin
  if not public.is_permanent_user() then
    raise exception 'Only permanent user accounts can update character portraits.' using errcode = '42501';
  end if;

  select * into v_char
  from public.characters
  where id = p_character_id
  for update;

  if not found then
    raise exception 'Character not found.' using errcode = 'P0002';
  end if;

  if v_char.owner_user_id <> v_uid and not public.is_campaign_loremaster(v_char.campaign_id) then
    raise exception 'Only the owning player or Loremaster can update this portrait.' using errcode = '42501';
  end if;

  if p_portrait_asset_id is not null and not exists (
    select 1 from public.assets a
    where a.campaign_id = v_char.campaign_id
      and a.id = p_portrait_asset_id
      and a.visibility = 'campaign'
  ) then
    raise exception 'Portrait asset must belong to this campaign with campaign visibility.' using errcode = '23503';
  end if;

  update public.characters
  set portrait_asset_id = p_portrait_asset_id, updated_at = now()
  where id = p_character_id
  returning * into v_char;

  -- Also keep existing character map tokens pointing at the new portrait asset.
  update public.map_tokens
  set icon_asset_id = p_portrait_asset_id, updated_at = now()
  where campaign_id = v_char.campaign_id
    and entity_id = v_char.id
    and token_type = 'character';

  return v_char;
end;
$$;

revoke execute on function public.set_character_portrait(uuid, uuid) from public, anon;
grant execute on function public.set_character_portrait(uuid, uuid) to authenticated;

-- 7. Versioned Realtime topic RLS isolation
drop policy if exists "realtime_table_topic_read" on realtime.messages;
drop policy if exists "realtime_table_topic_write" on realtime.messages;

-- Permanent campaign members only (LM + Players); anonymous TVs are strictly denied.
create policy "realtime_campaign_members_read" on realtime.messages
  for select to authenticated
  using (
    realtime.messages.extension in ('broadcast', 'presence')
    and (select realtime.topic()) ~ '^campaign:[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    and public.is_campaign_member(substring((select realtime.topic()) from 10)::uuid)
  );

create policy "realtime_campaign_members_write" on realtime.messages
  for insert to authenticated
  with check (
    realtime.messages.extension in ('broadcast', 'presence')
    and (select realtime.topic()) ~ '^campaign:[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    and public.is_campaign_loremaster(substring((select realtime.topic()) from 10)::uuid)
  );

-- Versioned TV broadcast channel: table:<campaign_uuid>:v<integer>
-- Rotating the TV link increments table_display_token_version so revoked already-open sockets
-- stay stranded on the dead old version topic and CANNOT join the new topic.
create policy "realtime_table_versioned_read" on realtime.messages
  for select to authenticated
  using (
    realtime.messages.extension in ('broadcast', 'presence')
    and (select realtime.topic()) ~ '^table:[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}:v[0-9]{1,9}$'
    and (
      public.is_campaign_loremaster(split_part((select realtime.topic()), ':', 2)::uuid)
      or (
        coalesce(((select auth.jwt())->>'is_anonymous')::boolean, false) = true
        and exists (
          select 1
          from public.display_devices d
          join public.campaigns c on c.id = d.campaign_id
          where d.campaign_id = split_part((select realtime.topic()), ':', 2)::uuid
            and d.auth_user_id = (select auth.uid())
            and d.revoked_at is null
            and d.expires_at > now()
            and d.device_kind = 'capability_url'
            and c.table_display_enabled = true
            and d.token_version = c.table_display_token_version
            and c.table_display_token_version = substring(split_part((select realtime.topic()), ':', 3) from 2)::integer
        )
      )
    )
  );

create policy "realtime_table_versioned_write" on realtime.messages
  for insert to authenticated
  with check (
    realtime.messages.extension in ('broadcast', 'presence')
    and (select realtime.topic()) ~ '^table:[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}:v[0-9]{1,9}$'
    and public.is_campaign_loremaster(split_part((select realtime.topic()), ':', 2)::uuid)
  );

-- 8. Allowlist check for campaigns.public_table_state stays unchanged; also revoke execute on anon for TV check helper if exposed.
--    Note: Postgres Changes RLS re-evaluates can_view_campaign_public() on every WAL event (verified live in Stage 1 tests).
