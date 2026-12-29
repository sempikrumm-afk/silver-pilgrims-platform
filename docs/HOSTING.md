# Host-Agnostic Frontend Deployment

The web app (`apps/web`) builds to a portable static SPA bundle at `apps/web/dist/`. No host-specific SDKs, middleware, or serverless functions are used.

## Build Command & Output
- **Build command:** `pnpm install && pnpm build`
- **Publish directory:** `apps/web/dist`
- **Required public environment variables:**
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_ANON_KEY`

> Never put `SUPABASE_SERVICE_ROLE_KEY`, database passwords, or private signing keys into `VITE_*` variables. Run `pnpm verify:no-service-role` after every build.

## SPA Fallback Configuration

- **Cloudflare Pages / Netlify:** Automatically served by `apps/web/public/_redirects`:
  ```text
  /* /index.html 200
  ```
- **Vercel:** Rename `apps/web/vercel.json.example` to `apps/web/vercel.json` when deploying on Vercel:
  ```json
  {
    "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
  }
  ```

All privileged backend operations run inside **Supabase PostgreSQL RPCs** and **Supabase Edge Functions**, keeping the frontend 100% portable across static hosts.
