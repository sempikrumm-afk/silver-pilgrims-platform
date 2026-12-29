# Phase 1 Security Architecture

## 1. Permanent Users vs. Paired Anonymous Table Displays
- **Permanent Users** (`is_anonymous = false`) have `profiles` rows, can join campaigns via `campaign-join-invite`, own LOTR 5E characters, and may hold `owner`, `loremaster`, `player`, or `viewer` roles.
- **Paired Table Displays** (`is_anonymous = true`) use Supabase Anonymous Auth bound explicitly in `public.display_devices` (`auth_user_id`, `campaign_id`, `revoked_at IS NULL`, `expires_at > now()`).
- RLS helpers enforce this distinction everywhere:
  - `is_permanent_user()` rejects anonymous device sessions.
  - `is_campaign_member(cid)` and `is_campaign_loremaster(cid)` require `is_permanent_user() = true`.
  - `is_active_display_device(cid)` requires `is_anonymous = true` AND an active unrevoked binding in `display_devices`.

## 2. Table Display Revocation & Realtime Caching Limits
Supabase Realtime caches `realtime.messages` RLS policies per open WebSocket connection until JWT refresh or expiry. Therefore, revocation combines four layers:
1. **Immediate cooperative disconnect:** `display-revoke` broadcasts `display:revoked` on `tv:<device_id>`; cooperative Table Displays immediately clear state, sign out, and return to `/pair`.
2. **Immediate REST / Storage denial:** `revoked_at = now()` and `auth_user_id = null` cause all subsequent PostgREST and Storage RLS checks to fail immediately.
3. **Refresh-token invalidation:** `display-revoke` calls `auth.admin.deleteUser(anon_uid)` server-side using `service_role`.
4. **Bounded cached-socket window:** `supabase/config.toml` sets `jwt_expiry = 300` (**5 minutes**, within the approved 5–15 min bound) so even a tampered WebSocket is terminated upon token expiration.

Private Loremaster payloads are **never** transmitted to Table Display channels:
- Hidden-token drag previews publish exclusively on `lm:<campaign_id>`.
- `campaign_private_state`, `character_private_notes`, and `map_private_notes` are excluded from `supabase_realtime` and blocked by RLS for players and TVs.

## 3. PostgreSQL Integrity & Field Guards
- Every campaign-owned table exposes `UNIQUE (campaign_id, id)` and references parent rows via **composite campaign-scoped foreign keys**, preventing cross-campaign links at the database level.
- Subtype tables (`characters`) lock `entity_type = 'character'` with a composite FK to `entities(campaign_id, id, entity_type)`.
- `campaigns.public_table_state` enforces a strict JSONB key allowlist (`is_valid_public_table_state`).
- `trg_guard_character_protected_fields` blocks direct player edits to protected/derived LOTR 5E fields (`inspiration`, `exhaustion_level`, `shadow_temporary`, `shadow_scars`, `total_shadow`, `fellowship_points`, `level`, `experience_points`, `wisdom_score`, `owner_user_id`, `campaign_id`, `is_company_member`, `hp_current`).
- Legitimate player actions use audited `SECURITY DEFINER` RPCs (Phase 1: `action_spend_inspiration`).

## 4. Zero Browser Secrets
`service_role` keys exist **only** inside server-side Supabase Edge Functions. `pnpm verify:no-service-role` scans `apps/web/dist/` after every build.
