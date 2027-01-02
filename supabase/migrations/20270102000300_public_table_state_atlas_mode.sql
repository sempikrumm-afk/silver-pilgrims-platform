-- Task 4: Extend campaigns.public_table_state allowlist with World Atlas TV display fields.
-- Strictly allows only player-safe presentation flags; rejects unknown/private GM keys
-- and validates enum values for displayMode and atlasMapKey when present.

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
        'publicMusicUrl',
        'displayMode',
        'atlasMapKey'
      )
    )
    and (
      not (state ? 'displayMode')
      or (
        jsonb_typeof(state->'displayMode') = 'string'
        and (state->>'displayMode') in ('world_atlas', 'custom_map')
      )
    )
    and (
      not (state ? 'atlasMapKey')
      or (
        jsonb_typeof(state->'atlasMapKey') = 'string'
        and (state->>'atlasMapKey') in ('world', 'dolAmroth')
      )
    );
$$;
