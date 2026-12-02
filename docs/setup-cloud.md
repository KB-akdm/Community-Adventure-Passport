# Cloud setup: Supabase + Cloudflare (R2, Worker, Pages)

The app works with none of this (guest mode). Follow these steps to turn on accounts, sync, private photos and hosting.
No keys are stored in the repo: `web/.env.example`, `worker/wrangler.toml` and `worker/.dev.vars.example` are all blank templates.

```
Browser app (Pages) --supabase-js--> Supabase (Auth, Postgres, RLS)
        |
        +--Bearer token--> Cloudflare Worker --R2 binding--> private R2 bucket
                               |
                               +--verifies the token with Supabase
```

## 1. Supabase

1. Create a project at https://supabase.com (free plan is fine).
2. **SQL Editor:** run `supabase/migrations/0001_init.sql`, then `supabase/migrations/0002_api_grants.sql`, then `supabase/seed.sql` (run the seed **once**; it also loads the FAQ).
   - CLI alternative: `npx supabase login`, `npx supabase link --project-ref <ref>`, `npx supabase db push`.
3. **Authentication -> Providers -> Email:** keep email + password on. For the competition, either turn **Confirm email** off (fastest) or configure custom SMTP, because built-in email is rate limited.
4. **Authentication -> URL Configuration:** set Site URL to your production URL (Render or Pages) and add both that URL and `http://localhost:5173` to Redirect URLs (used by password reset).
5. **Project Settings -> API:** copy the **Project URL** and the **anon / publishable key**. These two are the only values the app needs. Never use the `service_role` key in this project.
6. Make yourself an admin (to approve suggestions and edit public content), in the SQL editor:
   ```sql
   update profiles set role = 'admin' where id = (select id from auth.users where email = 'you@example.com');
   ```

## 2. Cloudflare R2 + Worker (photos)

```powershell
cd worker
npm install
npx wrangler login
npx wrangler r2 bucket create adventure-passport-photos
```

1. Edit `worker/wrangler.toml` and fill `SUPABASE_URL`, `SUPABASE_ANON_KEY` and `ALLOWED_ORIGINS` (your deployed Render or Pages URL plus `http://localhost:5173`).
2. Deploy: `npm run deploy`. Wrangler prints the Worker URL, like `https://passport-api.<you>.workers.dev`.
3. Test: open `<worker-url>/api/health`. You should see `{"ok":true,"configured":true}`.
4. The Worker also runs a daily cron that pings Supabase so the free project never pauses.
5. Optional destination photos: upload images to the bucket under `public/destinations/` (dashboard, or `npx wrangler r2 object put adventure-passport-photos/public/destinations/riverside-park.webp --file ./riverside-park.webp`), then set `image_key` on the destination row to `public/destinations/riverside-park.webp`. The app falls back to the illustration when there is no image or no internet.

Local testing: copy `worker/.dev.vars.example` to `worker/.dev.vars`, fill it, run `npm run dev`.

## 3. Web app

```powershell
cd web
copy .env.example .env
```

Fill `.env`:

| Variable | Value |
|---|---|
| `VITE_SUPABASE_URL` | Supabase Project URL |
| `VITE_SUPABASE_ANON_KEY` | Supabase anon / publishable key |
| `VITE_PHOTO_API_URL` | Worker URL, no trailing slash |

Then `npm run dev`. The top-right button changes from **Guest** to **Sign in**.

## 4. Render.com (hosting)

The root `render.yaml` configures the Vite app as a static site, including SPA route rewrites and security headers.

1. Push the project to a Git provider connected to Render.
2. In Render, choose **New + -> Blueprint**, select the repository, and deploy the `render.yaml` Blueprint.
3. When prompted, set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to your Supabase project URL and anon / publishable key. Never use the `service_role` key.
4. After the first deploy, copy the `onrender.com` URL into Supabase **Authentication -> URL Configuration** as the Site URL and an allowed Redirect URL.
5. If using the photo Worker, set `VITE_PHOTO_API_URL` in the Render service environment, then redeploy. Also add the Render URL to the Worker `ALLOWED_ORIGINS`.

## 5. Cloudflare Pages (hosting)

```powershell
cd web
npm run deploy:pages
```

The first run asks you to create the Pages project (use the name `adventure-passport`, or edit the script). Because Vite reads `.env` at build time, build on a machine that has your `.env`, or set the three `VITE_*` variables in the Pages project settings if you connect it to Git. `public/_redirects` makes page refreshes work and `public/_headers` adds security headers.

## 6. Keep the database awake (competition checklist)

The Worker cron covers it. As a second layer, add repo secrets `SUPABASE_URL` and `SUPABASE_ANON_KEY` and the workflow `.github/workflows/keepalive.yml` pings daily. Open the Supabase dashboard the day before to confirm the project is active.

## 7. Demo accounts

Create two or three accounts through the app's sign-up form **before** the competition and add some check-ins so reports look full. Do not create accounts live in front of judges.

## How syncing works

- Every change is saved on the device first (IndexedDB), then queued in the **outbox**.
- When online and signed in, the outbox uploads in order. Every write is an upsert by a client-made UUID, so retries never duplicate.
- After uploading, the app pulls fresh data (places, challenges, events, your check-ins, joins, RSVPs, presets, profile). It never overwrites work that has not uploaded yet.
- Check-ins made as a guest are uploaded to the account on first sign-in. If a different person signs in on the same device, the previous person's local data is cleared first.
- The server can still reject a change (for example a duplicate stamp). That change is rolled back on the device instead of blocking the queue.
