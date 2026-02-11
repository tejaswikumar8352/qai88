# qai88 MVP

qai88 is a utility-first platform for model-to-hardware fit decisions and benchmark aggregation.

## Stack

- Next.js App Router + Tailwind CSS
- Prisma + Postgres
- Route handlers for MVP API endpoints

## Features shipped

- `/` homepage
- `/can-i-run` model-fit estimator (FIT / FIT-WITH-SWAP / NO-FIT + speed tier)
- `/benchmarks` filterable leaderboard
- `/submit` anonymous benchmark submission form
- `/models/[slug]` model programmatic page
- `/hardware/[slug]` hardware programmatic page
- `/compare/[a]-vs-[b]` model comparison page
- `/daily` manual seeded TL;DR page
- SEO essentials: sitemap, robots, OpenGraph metadata

## Data model

Implemented in `prisma/schema.prisma`:

- `Model`
- `Quantization`
- `HardwareProfile`
- `Runtime`
- `Benchmark`
- `RunEstimate` as derived app-level function (`lib/estimator.ts`)

`Benchmark` includes moderation metadata for safer anonymous submissions:
- `moderationStatus` (`PUBLISHED`/`PENDING`/`REJECTED`)
- `isFlagged`, `flagReason`
- `submitterHash`, `source`

## Local setup

1. Install dependencies

```bash
npm install
```

2. Create env file

```bash
cp .env.example .env
```

3. Push schema + generate Prisma client

```bash
npm run db:push
npm run prisma:generate
```

4. Seed sample data (8 models + 20 benchmark rows)

```bash
npm run prisma:seed
```

5. Run app

```bash
npm run dev
```

## Notes

- No auth is required for benchmark submission in MVP.
- Submissions are validated server-side in `app/api/benchmarks/route.ts`.
- Anonymous submissions use IP+UA hashing (`SUBMISSION_HASH_SALT`) for duplicate/abuse controls.
- Rate limiting is applied per submitter fingerprint in `lib/rate-limit.ts` (Upstash Redis when configured, in-memory fallback otherwise).
- Flagged or pending rows are excluded from public leaderboard queries.
- Cache strategy uses `unstable_cache` and tag revalidation in `lib/data.ts`.
