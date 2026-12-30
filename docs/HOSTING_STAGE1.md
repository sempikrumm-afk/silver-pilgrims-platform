# Stage 1 Zero-Cost Hosting Guide (`$0` Budget)

Both hosting layers stay strictly on **free tiers with no billing card or paid overages**.

## 1. Hosted Supabase Free Development Project (`$0`)

1. Sign in at https://supabase.com/dashboard and create a **Free** project (no credit card required).
   - Quotas: `500 MB` Postgres DB, `1 GB` Storage, `5 GB` uncached egress/mo, `50,000` MAU, `500k` Edge Function invocations/mo, `2M` Realtime messages/mo.
   - Free projects pause after **7 days of inactivity** (resume from Dashboard before game night) and have **no automatic backups** (use the in-app **Backups → Export Full Backup (`.spbackup.zip`)** button regularly!).
2. Apply migrations & deploy Edge Functions (from `silver-pilgrims-platform`):
   ```bash
   pnpm exec supabase link --project-ref <your-project-ref>
   pnpm exec supabase db push
   pnpm exec supabase functions deploy campaign-join-invite display-create-pairing display-claim-pairing display-revoke tv-open-session tv-rotate-link
   ```
3. In **Authentication → URL Configuration**:
   - Site URL: `https://<your-project>.pages.dev`
   - Redirect URLs: `https://<your-project>.pages.dev/**`, `https://*.pages.dev/**`, `http://localhost:5173/**`
4. In **Authentication → Providers**:
   - Enable **Anonymous Sign-Ins** (required for read-only `/tv#<token>` sessions).
   - Enable **Email** (supports password and Magic Link).
   - Enable **Google**:
     1. Create a free Google Cloud project → **OAuth consent screen** (`External`, add your players as test users while in Testing).
     2. Create **OAuth Client ID** → **Web application**.
     3. Authorized redirect URI: `https://<your-project-ref>.supabase.co/auth/v1/callback`.
     4. Paste the Client ID and Client Secret into Supabase **Authentication → Providers → Google**.
5. In **Authentication → Settings → JWT expiry**, set **`300`** seconds (5 minutes).
6. In **Realtime → Settings**, disable **"Allow public access"** so only authorized private channels (`lm:`, `campaign:`, `table:*:v*`, `tv:`) are permitted.

## 2. Cloudflare Pages Free Deployment (`$0`)

1. Sign in at https://dash.cloudflare.com → **Workers & Pages → Create → Pages → Connect to Git**.
2. Select the private repo `sempikrumm-afk/silver-pilgrims-platform` (`main` branch).
3. Build settings:
   - **Root directory:** `/` (leave default)
   - **Build command:** `pnpm build`
   - **Build output directory:** `apps/web/dist`
   - **Environment variables (Production & Preview):**
     - `VITE_SUPABASE_URL` = `https://<your-project-ref>.supabase.co`
     - `VITE_SUPABASE_ANON_KEY` = your project's public `anon` / publishable key
     - **NEVER** add `SUPABASE_SERVICE_ROLE_KEY` to Cloudflare Pages!
4. Security headers (`Referrer-Policy: no-referrer`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`) and SPA rewrites (`/* /index.html 200`) are already included in `apps/web/public/_headers` and `apps/web/public/_redirects`.

## 3. Operational Guardrails

- Never attach a billing card or enable Pro/overage plans without explicit approval.
- Do not share your `/tv#<token>` URL publicly; rotate it immediately from **TV & Invites → Rotate TV Link** if ever exposed.
- Keep periodic `.spbackup.zip` archives (which include actual uploaded portraits & maps!) saved off-platform.
