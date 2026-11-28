# ApexJEE — JEE Command Centre

An all-in-one JEE Main & Advanced preparation dashboard built with Next.js, TypeScript, Prisma and NextAuth.

## Features

- **Dashboard** — exam countdown, latest score, personal best, accuracy trends
- **Analytics** — score progression, subject-wise averages, Main vs Advanced splits
- **Formula Hub** — 750+ curated JEE formulas with search, bookmarks and LaTeX rendering
- **Sheets** — downloadable chapter formula-sheet PDFs (stored in the database)
- **Short Notes** — written notes and handwritten PDF notes per chapter
- **PYQs** — previous-year questions section
- **Mock Tests** — record every mock with per-subject marks and analysis
- **Question Practice** — practice question log
- **Mistake Book** — convert mistakes into marks
- **Revision Tracker** — chapter and formula revision cycles with due dates
- **Goals & Targets** — exam-date based goal tracking
- **Settings & Data** — profile, import/export of your data

## Tech Stack

- Next.js 16 (App Router, standalone output) + React 19
- TypeScript, Tailwind CSS 4, shadcn/ui, framer-motion
- Prisma ORM + PostgreSQL (Supabase)
- NextAuth (credentials provider, username + password)
- Recharts, KaTeX, zustand

## Project Structure

```
src/
  app/            # App Router pages and API routes
  components/jee  # Application views and shell (sidebar, auth screen, views)
  components/ui   # shadcn/ui primitives
  hooks/          # Data fetching hooks
  lib/            # Auth options, prisma client, store, analytics
prisma/
  schema.prisma   # User, Profile, MockTest, QuestionLog, Mistake, Revision, Goal, Sheet, ...
public/pdfs/      # Chapter PDF assets (see note below)
```

## Getting Started (local)

```bash
bun install        # or npm install
bun run db:generate
bun run db:push    # creates tables via prisma db push
bun run dev        # http://localhost:3000
```

## Environment Variables

Copy `.env.example` to `.env` and fill in your values (never commit the real `.env`):

| Variable | Purpose |
| --- | --- |
| `SUPABASE_DATABASE_URL` | Postgres connection string used by Prisma (pooled) |
| `SUPABASE_DIRECT_URL` | Direct (non-pooled) connection for migrations/db push |
| `NEXTAUTH_URL` | Canonical app URL (e.g. `http://localhost:3000`) |
| `NEXTAUTH_SECRET` | Random secret used to sign session JWTs (e.g. `openssl rand -base64 32`) |

## Database

The Prisma schema lives in `prisma/schema.prisma`. Tables are managed with `prisma db push`
(no migration files in this repo). User data, formula content, mock tests and PDF sheet
files (stored as bytes in the `Sheet.data` column) all live in PostgreSQL.

## Deployment (Vercel + Supabase)

1. Create a Supabase project, copy the pooled + direct connection strings.
2. Import this repo into Vercel (framework auto-detected).
3. Set the four environment variables above in the Vercel project
   (`NEXTAUTH_URL` = your production URL, `NEXTAUTH_SECRET` = a fresh random secret).
4. Run `bun run db:push` once against the production database from your machine.
5. Deploy — no build-time database access is required.

Note: `package.json` build script produces a standalone Next.js server; Vercel handles
this automatically, other hosts can run `bun run start` after `bun run build`.

## Repository Notes

- `public/pdfs/` chapter PDFs and `scripts/seed/` formula seed sources are not included
  in this repository (large binary/data assets). They are not required to build or run —
  all content is served from the database.
- `bun.lock` omitted; dependency ranges in `package.json` are the source of truth.

---

Made By Sandesh
