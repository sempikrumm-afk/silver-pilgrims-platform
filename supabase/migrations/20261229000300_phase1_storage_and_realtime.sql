-- Phase 1 Storage Bucket ACLs & Realtime Authorization
-- Path convention: campaigns/{campaign_id}/{campaign|loremaster}/{category}/{filename}
-- Note: Do NOT run ALTER TABLE realtime.messages ENABLE ROW LEVEL SECURITY (owned by supabase_realtime).

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'campaign-assets',
  'campaign-assets',
  false,
  20971520,
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Helper: safely parse campaign UUID from storage object path segment 2 ('campaigns/<uuid>/...')
create or replace function public.storage_object_campaign_id(p_name text)
returns uuid
language plpgsql
immutable
as $$
declare
  v_parts text[];
begin
  v_parts := storage.foldername(p_name);
  if array_length(v_parts, 1) < 3 or v_parts[1] <> 'campaigns' then
    return null;
  end if;
  return v_parts[2]::uuid;
exception when invalid_text_representation then
  return null;
end;
$$;

create or replace function public.storage_object_visibility(p_name text)
returns text
language sql
immutable
as $$
  select (storage.foldername(p_name))[3];
$$;

-- Storage READ: public campaign/ prefix for members & active TVs; loremaster/ prefix for LM only
create policy "campaign_assets_select_public" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'campaign-assets'
    and public.storage_object_visibility(name) = 'campaign'
    and public.storage_object_campaign_id(name) is not null
    and public.can_view_campaign_public(public.storage_object_campaign_id(name))
  );

create policy "campaign_assets_select_lm" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'campaign-assets'
    and public.storage_object_campaign_id(name) is not null
    and public.is_campaign_loremaster(public.storage_object_campaign_id(name))
  );

-- Storage INSERT: LM can upload anywhere in campaign; permanent players can upload ONLY own portraits
create policy "campaign_assets_insert_lm_or_own_portrait" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'campaign-assets'
    and public.storage_object_campaign_id(name) is not null
    and (
      public.is_campaign_loremaster(public.storage_object_campaign_id(name))
      or (
        public.is_campaign_member(public.storage_object_campaign_id(name))
        and public.storage_object_visibility(name) = 'campaign'
        and (storage.foldername(name))[4] = 'portraits'
        and (storage.foldername(name))[5] = (select auth.uid())::text
      )
    )
  );

-- Storage DELETE: LM or owning portrait uploader
create policy "campaign_assets_delete_lm_or_own_portrait" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'campaign-assets'
    and public.storage_object_campaign_id(name) is not null
    and (
      public.is_campaign_loremaster(public.storage_object_campaign_id(name))
      or (
        public.is_campaign_member(public.storage_object_campaign_id(name))
        and public.storage_object_visibility(name) = 'campaign'
        and (storage.foldername(name))[4] = 'portraits'
        and (storage.foldername(name))[5] = (select auth.uid())::text
      )
    )
  );

-- Realtime Postgres Changes publication (authoritative public state changes only)
-- Private notes & private campaign state are intentionally omitted from TV-facing publications.
alter publication supabase_realtime add table public.campaigns;
alter publication supabase_realtime add table public.characters;
alter publication supabase_realtime add table public.map_tokens;
alter publication supabase_realtime add table public.maps;

-- Realtime private Broadcast & Presence authorization on realtime.messages
-- Topic formats:
--   lm:<campaign_uuid>    -> Loremaster-only (hidden-token drag previews, private pings)
--   table:<campaign_uuid> -> Campaign members + active paired TVs (visible previews/pings)
--   tv:<device_uuid>      -> Control channel for instant cooperative revocation signal
create policy "realtime_lm_topic_read" on realtime.messages
  for select to authenticated
  using (
    realtime.messages.extension in ('broadcast', 'presence')
    and (select realtime.topic()) ~ '^lm:[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    and public.is_campaign_loremaster(substring((select realtime.topic()) from 4)::uuid)
  );

create policy "realtime_lm_topic_write" on realtime.messages
  for insert to authenticated
  with check (
    realtime.messages.extension in ('broadcast', 'presence')
    and (select realtime.topic()) ~ '^lm:[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    and public.is_campaign_loremaster(substring((select realtime.topic()) from 4)::uuid)
  );

create policy "realtime_table_topic_read" on realtime.messages
  for select to authenticated
  using (
    realtime.messages.extension in ('broadcast', 'presence')
    and (select realtime.topic()) ~ '^table:[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    and public.can_view_campaign_public(substring((select realtime.topic()) from 7)::uuid)
  );

create policy "realtime_table_topic_write" on realtime.messages
  for insert to authenticated
  with check (
    realtime.messages.extension in ('broadcast', 'presence')
    and (select realtime.topic()) ~ '^table:[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    and public.is_campaign_loremaster(substring((select realtime.topic()) from 7)::uuid)
  );

create policy "realtime_tv_control_read" on realtime.messages
  for select to authenticated
  using (
    realtime.messages.extension = 'broadcast'
    and (select realtime.topic()) ~ '^tv:[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    and exists (
      select 1 from public.display_devices d
      where d.id = substring((select realtime.topic()) from 4)::uuid
        and d.auth_user_id = (select auth.uid())
        and d.revoked_at is null
        and d.expires_at > now()
    )
  );

create policy "realtime_tv_control_write" on realtime.messages
  for insert to authenticated
  with check (
    realtime.messages.extension = 'broadcast'
    and (select realtime.topic()) ~ '^tv:[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    and exists (
      select 1 from public.display_devices d
      where d.id = substring((select realtime.topic()) from 4)::uuid
        and public.is_campaign_loremaster(d.campaign_id)
    )
  );
