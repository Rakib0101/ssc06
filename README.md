# এসএসসি ২০০৬ — ২০ বছর পূর্তি

Reunion site for the SSC 2006 batch. Next.js (App Router) on Vercel + Supabase (Postgres + Storage).

## Features
- **কাউন্টডাউন** to the event, rotating "নকলের চিরকুট"
- **হাজিরা খাতা** — RSVP with a live per-বিভাগ chart
- **বন্ধুদের খাতা** — searchable batch directory (members can hide their phone; edit from the same browser)
- **চাঁদা** — members report payments (bKash/Nagad/Rocket + TrxID); organizers verify in `/admin`
- **স্মৃতির অ্যালবাম** — photo uploads go straight into a 2×2 slider; organizers can delete any photo in `/admin`
- **/admin** — edit event info (venue, time, wallet numbers, goal), verify চাঁদা, delete photos, manage members

## Local development
```bash
npm install
npx vercel link            # link to the Vercel project
npx vercel env pull .env.local
npm run db:migrate         # applies supabase/schema.sql (idempotent)
npm run dev
```

## Environment
Supabase variables are injected by the Vercel ⇄ Supabase integration. Set `ADMIN_PASSWORD` yourself. See `.env.example`.

## Security model
All tables have RLS enabled with no policies — only the server (service role key) reads/writes them.
Photo uploads use one-time signed upload URLs issued by the server.
