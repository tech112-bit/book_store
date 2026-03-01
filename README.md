# Bookstore (Next.js + PostgreSQL)

Production-oriented bookstore web app with:

- User and admin authentication (JWT in httpOnly cookies)
- CSRF protection for state-changing endpoints
- Rate limiting backed by Postgres (`rate_limit_buckets`)
- Admin audit logging
- Admin MFA (TOTP, encrypted secret at rest)
- DB-backed catalog and persisted checkout orders

## Tech Stack

- Next.js App Router (React 19)
- PostgreSQL (`pg`) + Prisma schema/migrations
- `jose` for JWT
- `bcryptjs` for password hashing

## Project Structure

- `src/app/*`: pages and API routes
- `src/lib/*`: auth, CSRF, rate limit, MFA, DB, catalog services
- `prisma/schema.prisma`: Prisma data model
- `prisma/migrations/*`: SQL migrations (source of truth for schema)
- `.github/workflows/ci.yml`: Linux CI for lint/typecheck/build

## Environment Variables

Use `.env.example` as reference.

Required for app startup:

- `DATABASE_URL`
- `AUTH_SECRET`
- `APP_BASE_URL`
- `ADMIN_EMAIL`
- `ADMIN_PASSWORD`

Common production vars:

- `SESSION_DAYS`
- `RESEND_API_KEY`, `RESEND_FROM_NAME`, `RESEND_FROM_EMAIL`
- `VPS_UPLOAD_URL`, `VPS_UPLOAD_USER`, `VPS_UPLOAD_PASS`
- `MFA_ISSUER` (optional)

## Local Development

1. Install deps:
```bash
npm ci
```
2. Generate Prisma client:
```bash
npm run prisma:generate
```
3. Apply migrations:
```bash
npm run prisma:migrate:dev
```
4. Run dev server:
```bash
npm run dev
```

## Quality Gates

```bash
npm run lint
npm run typecheck
npm run build
```

## Database and Migrations

Schema changes must go through Prisma migrations.

- Dev migration: `npm run prisma:migrate:dev`
- Production migration: `npm run prisma:migrate:deploy`

Do not add runtime `CREATE TABLE`/`ALTER TABLE` logic in application request paths.

## Deployment Runbook

1. Prepare production env vars (no dev defaults).
2. Deploy app code.
3. Run DB migrations:
```bash
npm run prisma:migrate:deploy
```
4. Generate Prisma client:
```bash
npm run prisma:generate
```
5. Build/start:
```bash
npm run build
npm run start
```

## CI

Linux CI is defined in:

- `.github/workflows/ci.yml`

It runs:

- `npm ci`
- `npm run prisma:generate`
- `npm run lint`
- `npm run typecheck`
- `npm run build`

This confirms build/type safety outside Windows/OneDrive constraints.

## Windows / OneDrive Build Note

If you see `spawn EPERM` during `next build` on Windows with OneDrive-synced paths, run CI/Linux build for authoritative validation and/or move workspace outside OneDrive before local production builds.

## Android App Path (Recommended)

Use PWA + Trusted Web Activity (TWA):

1. Add production PWA assets (`manifest.webmanifest`, icons, service worker strategy).
2. Host on HTTPS domain.
3. Add `/.well-known/assetlinks.json`.
4. Wrap with Bubblewrap to produce Android project.
5. Build/sign AAB and publish to Play Store.
