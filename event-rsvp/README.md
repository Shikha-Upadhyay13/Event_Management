# GatherCount (Event RSVP Platform v1)

Production-oriented wedding RSVP app: hosts create multi-ceremony events, share a digital invite link, collect household replies (headcount + food preference), and export a catering sheet.

## Stack

- Next.js 15 (App Router) + TypeScript
- PostgreSQL + Prisma
- Auth.js (magic link + optional Google)
- Tailwind CSS + shadcn-style UI primitives
- Vitest + GitHub Actions CI
- Optional Sentry

## Local setup

### 1. Prerequisites

- Node.js 22+
- Docker (for local Postgres) **or** a Neon/Supabase Postgres URL

### 2. Install

```bash
cd event-rsvp
npm install
cp .env.example .env
```

Generate an auth secret:

```bash
openssl rand -base64 32
```

Put it in `.env` as `AUTH_SECRET`.

### 3. Database

```bash
docker compose up -d
npx prisma migrate deploy
npx prisma generate
npm run db:seed
```

### 4. Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Host login uses a **magic link**. Without `AUTH_RESEND_KEY`, the link is printed in the server console.

Optional:

- `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` for Google sign-in
- `AUTH_RESEND_KEY` + `EMAIL_FROM` for real email delivery
- `SENTRY_DSN` / `NEXT_PUBLIC_SENTRY_DSN` for error tracking

## Scripts

| Script | Purpose |
|--------|---------|
| `npm run dev` | Local app |
| `npm run build` | Production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript |
| `npm test` | Unit tests |
| `npm run db:migrate` | Create/apply migrations (dev) |
| `npm run db:migrate:deploy` | Apply migrations (CI/prod) |
| `npm run db:seed` | Demo wedding + sample RSVP |

## Product routes

| Route | Who |
|-------|-----|
| `/` | Marketing |
| `/login` | Host auth |
| `/dashboard` | Host event list |
| `/events/new` | Create wedding + default ceremonies |
| `/events/[id]` | Ceremonies, replies, catering sheet |
| `/events/[id]/invite` | Poster theme, WhatsApp share link |
| `/i/[token]` | Public guest RSVP (no login) |
| `/api/og/[token]` | Dynamic invite poster |

## Deploy (Vercel + Neon)

1. Create a Neon Postgres database and copy `DATABASE_URL`.
2. Import the GitHub repo into Vercel; set Root Directory to `event-rsvp` if the app stays nested.
3. Set env vars: `DATABASE_URL`, `AUTH_SECRET`, `NEXT_PUBLIC_APP_URL`, and auth/email keys.
4. Build command: `npx prisma generate && npm run build`
5. After first deploy, run migrations once:

```bash
npx prisma migrate deploy
```

(or add that to a Vercel build step / release command)

6. Optional: add Sentry DSN env vars.

## Security notes (v1)

- Guests never authenticate; invite tokens are cryptographically random.
- Host mutations check event ownership on every server action.
- Public RSVP submits are rate-limited per IP + token (in-memory; swap for Redis/Upstash on multi-instance).
- Zod validates all writes.

## People, digests, and Assistant

- `/people` — search/filter households; `/people/[id]` for ceremony detail
- Event Overview/Replies — **Copy WhatsApp summary** (and email digest when `AUTH_RESEND_KEY` is set)
- `/assistant` — grounded chat via Neon AI Gateway (`neon env pull --service ai-gateway` + prepaid credits)
- Guests can update a reply by entering the same phone on `/i/[token]`

## Still later

Vendor marketplace, WhatsApp Business API, birthday/corporate templates, payments.
