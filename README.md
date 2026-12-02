# Community Adventure Passport

FBLA 2026-27 Exploring Coding & Programming (Middle School) - *Adventure Awaits*.
Built from `adventure-passport-build-plan.md`.

A web app that helps people **Discover** local places (parks, museums, libraries, historic sites, trails, attractions), **Track** visits with a stamp passport and journal, and **Engage** with the community through badges, challenges, events and suggestions. It works **fully offline**.

## Quick start (no accounts needed)

```powershell
cd web
npm install
npm run dev        # http://localhost:5173
npm test           # unit + integration tests
npm run build && npm run preview   # offline-capable production build
```

Without Supabase configured the app runs in **guest/local mode**: all data is saved in IndexedDB on the device.

## Cloud setup (optional)

Accounts, sync, private photos and hosting are fully wired up; they just need your own Supabase project and Cloudflare account. All env files are blank templates (`web/.env.example`, `worker/wrangler.toml`, `worker/.dev.vars.example`).

Step by step: **[docs/setup-cloud.md](docs/setup-cloud.md)**.

## What is where

| Folder | Contents |
|---|---|
| `web/src/features` | Pages: explore, destination, passport, community, reports, help, recommender, settings, auth |
| `web/src/lib` | Pure logic: schemas (zod), csv, reportBuilder, recommend, helpAssistant, sync (outbox), db (Dexie) |
| `web/src/data` | Destinations, badges, FAQ, challenges/events |
| `worker/` | Cloudflare Worker photo API (size, type and ownership checks) |
| `supabase/` | SQL migrations (RLS, triggers, RPC) and seed |

## Features vs. rating sheet

- **Validation (3 layers):** zod in the UI, constraints/triggers in Postgres, byte checks in the Worker.
- **Offline-first:** IndexedDB + outbox queue with client UUIDs and upserts; sync chip shows state.
- **Intelligent features:** offline Help Assistant (fuzzy Q&A + "Take me there") and a transparent recommender.
- **Reports:** choose range, categories, sections and sort; charts; CSV; print/PDF; saved presets.
- **Accessibility:** skip link, ARIA live regions, keyboard nav, light/dark/high-contrast themes, text size.

## Before competing (TODO for the team)

- [ ] Replace the SAMPLE destinations in `web/src/data/destinations.js` and `supabase/seed.sql` with 20-40 real local places, and list sources in `SOURCES.md`.
- [ ] Fill in `docs/` (user guide, architecture) in your own words and add screenshots.
- [ ] Run `npm run lint`, `npm test` and a Lighthouse accessibility check.
- [ ] Follow the readiness checklist in the build plan (section 16).

See `CREDITS.md` for libraries and attribution.
