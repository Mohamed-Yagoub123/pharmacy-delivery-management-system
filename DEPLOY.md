# Production deploy

Hardening checklist for running PDMS beyond local Docker.

## Recommended stack

| Piece | Suggestion |
|-------|------------|
| Web + API | [Vercel](https://vercel.com) or any Node 20 host (`npm run build:web` → `npm run start -w @pdms/web`) |
| Database | Managed Postgres (Neon, Supabase, RDS, Railway) |
| Driver app | Expo EAS Build + store / internal distribution |
| Files (proof photos) | Local `public/proof` works on a single VM; use S3/R2 for multi-instance |

## Environment

Set these in the host secrets (never commit):

```env
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/pdms?sslmode=require
JWT_SECRET=long-random-string
NODE_ENV=production
```

Driver app:

```env
EXPO_PUBLIC_API_URL=https://your-api.example.com
```

## Database

```bash
npm install
npm run db:generate
npm run db:migrate:deploy -w @pdms/web
# optional seed only for demos — do not seed production with password123
```

## Build & run web

```bash
npm run build:web
npm run start -w @pdms/web
```

Or on Vercel: root directory monorepo, build command `npm run build:web`, output from Next.js defaults for `apps/web` (configure workspace).

## Security checklist

- [ ] Strong unique `JWT_SECRET`
- [ ] TLS / HTTPS only
- [ ] Postgres not publicly writable; SSL required
- [ ] Rotate demo passwords; disable or delete seed accounts
- [ ] Restrict CORS / API URL to known hosts for the driver app
- [ ] Backups: daily automated Postgres backups + restore test
- [ ] Proof photos: move off local disk if you scale horizontally
- [ ] Realtime SSE works on a **single** Node instance; for multi-instance use Redis pub/sub or a hosted realtime service

## Backups

1. Enable provider automated backups (PITR if available).
2. Weekly `pg_dump` to object storage for an independent copy.
3. Document restore: create DB → restore dump → `db:migrate:deploy` if needed → smoke login.

## Smoke test after deploy

1. Login as pharmacy admin / staff
2. Create order → print packing slip → assign via Dispatch
3. Driver completes with photo + signature name
4. Confirm proof appears on order detail
5. Support message updates without long wait
