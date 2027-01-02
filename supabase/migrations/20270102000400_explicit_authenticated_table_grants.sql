-- Task 6: Explicit idempotent grants for hosted Supabase projects.
-- Hosted Supabase projects may not auto-grant privileges on public.* to authenticated/service_role
-- (causing 42501 permission denied for table campaign_members, etc.).
--
-- SECURITY:
--   * Never grant table-wide SELECT on public.campaigns or public.display_devices.
--     Keep strict column-level SELECT grants so invite_code_hash, table_display_token_hash,
--     and pairing_code_hash remain unreadable to all clients.
--   * Anonymous TV displays authenticate as role `authenticated` with JWT claim is_anonymous=true;
--     Postgres role `anon` stays revoked on all campaign/character/atlas/display tables.
--   * Also adds optional image_url column on public.atlas_places for Workshop backup artwork URLs.

-- 1. Optional player-safe artwork URL on atlas_places (separate from reference_map_url)
alter table public.atlas_places
  add column if not exists image_url text;

-- 2. Schema & sequence usage
grant usage on schema public to anon, authenticated, service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;

-- 3. Service role full privileges on existing public tables/views/sequences (for Edge Functions)
grant select, insert, update, delete on all tables in schema public to service_role;

-- 4. Revoke table-wide access from anon on all public tables (fail-closed)
revoke all on public.profiles from anon;
revoke all on public.campaigns from anon;
revoke all on public.campaign_private_state from anon;
revoke all on public.campaign_members from anon;
revoke all on public.display_devices from anon;
revoke all on public.assets from anon;
revoke all on public.maps from anon;
revoke all on public.map_private_notes from anon;
revoke all on public.entities from anon;
revoke all on public.entity_links from anon;
revoke all on public.phase1_option_catalog from anon;
revoke all on public.characters from anon;
revoke all on public.character_private_notes from anon;
revoke all on public.character_action_log from anon;
revoke all on public.map_tokens from anon;
revoke all on public.campaign_events from anon;
revoke all on public.atlas_places from anon;
revoke all on public.atlas_place_private_notes from anon;
revoke all on public.atlas_company_positions from anon;
revoke all on public.characters_with_conditions from anon;

-- 5. Explicit table grants for authenticated (RLS enforces tenant & role isolation)
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.campaign_private_state to authenticated;
grant select, insert, update, delete on public.campaign_members to authenticated;
grant select, insert, update, delete on public.assets to authenticated;
grant select, insert, update, delete on public.maps to authenticated;
grant select, insert, update, delete on public.map_private_notes to authenticated;
grant select, insert, update, delete on public.entities to authenticated;
grant select, insert, update, delete on public.entity_links to authenticated;
grant select on public.phase1_option_catalog to authenticated;
grant select, insert, update, delete on public.characters to authenticated;
grant select, insert, update, delete on public.character_private_notes to authenticated;
grant select on public.character_action_log to authenticated;
grant select, insert, update, delete on public.map_tokens to authenticated;
grant select, insert on public.campaign_events to authenticated;
grant select, insert, update, delete on public.atlas_places to authenticated;
grant select, insert, update, delete on public.atlas_place_private_notes to authenticated;
grant select, insert, update, delete on public.atlas_company_positions to authenticated;
grant select on public.characters_with_conditions to authenticated;

-- 6. Strict column-level grants on public.campaigns (NO table-wide SELECT!)
revoke all on public.campaigns from authenticated;
grant select (
  id, slug, name, lotr_rules_version, description, invite_enabled, invite_updated_at,
  active_map_id, public_table_state, theme_config, fellowship_pool,
  table_display_enabled, table_display_token_version, table_display_rotated_at,
  created_by, created_at, updated_at
) on public.campaigns to authenticated;
grant update (
  name, description, invite_enabled, active_map_id, public_table_state, theme_config
) on public.campaigns to authenticated;

-- 7. Strict column-level grants on public.display_devices (NO table-wide SELECT!)
revoke all on public.display_devices from authenticated;
grant select (
  id, campaign_id, name, auth_user_id, pairing_expires_at,
  paired_at, expires_at, revoked_at, last_seen_at,
  device_kind, token_version, created_by, created_at
) on public.display_devices to authenticated;

-- 8. Explicit EXECUTE grants on RLS helpers
grant execute on function public.is_permanent_user() to authenticated, service_role;
grant execute on function public.is_campaign_member(uuid) to authenticated, service_role;
grant execute on function public.is_campaign_loremaster(uuid) to authenticated, service_role;
grant execute on function public.is_active_display_device(uuid) to authenticated, service_role;
grant execute on function public.can_view_campaign_public(uuid) to authenticated, service_role;
grant execute on function public.is_valid_public_table_state(jsonb) to authenticated, service_role;
grant execute on function public.storage_object_campaign_id(text) to authenticated, service_role;
grant execute on function public.storage_object_visibility(text) to authenticated, service_role;

-- 9. Explicit EXECUTE grants on SECURITY DEFINER RPCs (revoked from public/anon)
revoke execute on function public.create_campaign(text, text, text) from public, anon;
revoke execute on function public.set_campaign_invite_code(uuid, text, boolean) from public, anon;
revoke execute on function public.create_character(uuid, text, text, text, text[], text, uuid) from public, anon;
revoke execute on function public.create_full_character(uuid, text, text, text, text, text, text[], text, text, text, uuid, jsonb, boolean) from public, anon;
revoke execute on function public.save_character_sheet(uuid, jsonb) from public, anon;
revoke execute on function public.action_spend_inspiration(uuid, text) from public, anon;
revoke execute on function public.set_character_portrait(uuid, uuid) from public, anon;
revoke execute on function public.update_fellowship_pool(uuid, integer, text) from public, anon;

grant execute on function public.create_campaign(text, text, text) to authenticated, service_role;
grant execute on function public.set_campaign_invite_code(uuid, text, boolean) to authenticated, service_role;
grant execute on function public.create_character(uuid, text, text, text, text[], text, uuid) to authenticated, service_role;
grant execute on function public.create_full_character(uuid, text, text, text, text, text, text[], text, text, text, uuid, jsonb, boolean) to authenticated, service_role;
grant execute on function public.save_character_sheet(uuid, jsonb) to authenticated, service_role;
grant execute on function public.action_spend_inspiration(uuid, text) to authenticated, service_role;
grant execute on function public.set_character_portrait(uuid, uuid) to authenticated, service_role;
grant execute on function public.update_fellowship_pool(uuid, integer, text) to authenticated, service_role;
