# Architecture

```
React UI  <->  IndexedDB (Dexie: destinations, checkIns, outbox, photos)
   |                                   |
   |  (when online + signed in)        v  outbox flush (upsert by client UUID)
   +-----> Supabase (Auth, Postgres, RLS, triggers, RPC)
   +-----> Cloudflare Worker /api/photos -> private R2 bucket
```

- **Offline-first:** reads and writes hit IndexedDB; `lib/sync.js` flushes queued changes in order. IDs are client UUIDs so retries are idempotent.
- **Validation:** `lib/schemas.js` (UI), `supabase/migrations/0001_init.sql` (DB), `worker/src/index.js` (files).
- **Security:** RLS on every table; badges awarded only by a security-definer trigger; Worker verifies the session and key ownership; no service keys in the browser.
- **Data model:** see the ER diagram in `adventure-passport-build-plan.md` section 5.
