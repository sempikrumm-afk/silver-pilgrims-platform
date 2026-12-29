# Adventures of the Silver Pilgrims — Platform

Cloud campaign management platform built exclusively for ***The Lord of the Rings Roleplaying* 5E (Free League)** using React, TypeScript, Vite, Leaflet, and Supabase (PostgreSQL, Auth, Storage, Realtime, Edge Functions).

> The legacy static prototype (`sempikrumm-afk/silver-pilgrims-atlas`) remains permanently preserved and untouched as an archival reference.

## Workspace Layout
- `apps/web` — Host-agnostic React + TypeScript + Vite SPA (Loremaster Console, Player Portal, Table Display)
- `packages/domain` — Normalized `[0..1]` coordinate math, Zod schemas, URL allowlists, shared types
- `packages/core-primitives` — Reusable technical primitives (injectable-RNG dice, checks, inventory, audit, turn order)
- `packages/lotr-rules-engine` — Single dedicated, versioned (`1.0.0`) LOTR Roleplaying 5E engine (official 19 skills, Shadow/Exhaustion derivation, axial hex math)
- `supabase/` — Local config (`jwt_expiry = 300`), ordered SQL migrations, Edge Functions, pgTAP tests
- `tests/integration/` — Live Supabase HTTP, Storage, Edge Function, and TV revocation tests

## Quick Start (Local, \$0)
1. `pnpm install`
2. `pnpm supabase:start` (requires Docker)
3. Copy `.env.example` to `.env` and fill the local anon key from `npx supabase status`
4. `pnpm test` (Vitest unit tests)
5. `pnpm test:db` (pgTAP RLS, FK & RPC security tests)
6. `pnpm build && pnpm verify:no-service-role`
7. `pnpm dev`

See [docs/HOSTING.md](docs/HOSTING.md) and [docs/SECURITY.md](docs/SECURITY.md) for details.
