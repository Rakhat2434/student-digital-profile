# Web application and core API (MVP)

Next.js 15 (React 19, TypeScript) application with the core REST API, PostgreSQL via Prisma 6 and Apache ECharts 5. All data is synthetic.

## Core scenario (MTR demonstration)

1. **Administrator** uploads a grades export (CSV or Excel). The system validates and cleans it and shows a report: accepted, fixed, duplicates removed, rejected, each issue with its line and reason, and the effect on the database. Nothing is saved until the administrator confirms; then the rows are written in one transaction with an import log.
2. **Indicators** are recalculated from the stored records on the next profile request: semester and cumulative credit-weighted GPA, on-time submission rate, component indices of confirmed achievements, GPA trend and early-warning flags.
3. **Student** sees the digital profile: indicator cards, GPA by semester (chart plus the same values in a table), a radar of five components as cohort percentiles, academic records with the calculation written out, achievements.
4. **Advisor** sees only assigned students with indicators and warnings, filters and sorts them, and opens a student's profile with the group average for comparison.

The seed loads semesters 1–5. The demo file `public/demo/grades_semester6_raw.csv` (downloadable on the import page) adds semester 6 and contains every type of error the cleaning handles.

## Run locally

Requirements: Node.js 20.9+ (22 recommended) and PostgreSQL 16 (Docker or a local install).

```bash
# from the repository root: start PostgreSQL in Docker
docker compose up -d db

cd apps/web
cp .env.example .env          # Windows PowerShell: Copy-Item .env.example .env
npm install
npm run setup                 # create tables + load synthetic data
npm run dev                   # http://localhost:3000
```

Without Docker, create a database and user `sdp`/`sdp` in a local PostgreSQL and keep the same `.env`.

Demo accounts (password `demo2026` for all): `admin@sdp.test`, `advisor1@sdp.test` … `advisor5@sdp.test`, `s0001@sdp.test` … `s0060@sdp.test`. The login page has one-click buttons for an administrator, an advisor and a student (S0015, advisor 1).

Reset the data before a demonstration: `npm run demo:reset`.

## Tests

```bash
npm test          # Vitest, tests in ../../tests/unit/web
npm run lint      # TypeScript type check
npm run build     # production build
```

| File | What it checks |
| --- | --- |
| `gpa.test.ts` | GPA rules from the requirements: worked example 3.62, failed course in denominator, pending excluded, cumulative recomputed (3.40 not 2.81), half-up rounding, retake warning |
| `cleaning.test.ts` | Cleaning of the synthetic dirty export: every row accounted for once, duplicates, decimal commas, ID format, out-of-range and missing values, unknown references, every imported row equals the clean source |
| `indicators.test.ts` | Data accuracy: GPA, credits, on-time rate and achievement counts equal `expected_semester_indicators.csv` for all 300 student-semesters; helper functions |
| `policies.test.ts` | Access rules: own profile, assigned students only, admin, deactivated accounts, import rights |

## Structure

| Path | Responsibility |
| --- | --- |
| `src/server/domain/` | Pure logic, no database: grading scale, GPA, indicators, cleaning, access rules |
| `src/server/services/` | Use cases that load data with Prisma and call the domain: profile, advisees, imports, auth |
| `src/server/auth/` | Session token (jose, HS256, HTTP-only cookie, 8 h), guard that reloads the user on every request |
| `src/app/api/` | Thin route handlers: validate input, resolve the user, call a service |
| `src/app/(student, teacher, admin, login)` | Server-rendered pages per role |
| `src/features/`, `src/components/` | UI: profile overview, records, achievements, advisee table, import wizard, charts |
| `prisma/` | Schema, migrations, synthetic seed |

## REST API

| Method and path | Role | Purpose |
| --- | --- | --- |
| `POST /api/auth/login`, `POST /api/auth/logout` | all | Start or end a session |
| `GET /api/profiles/:code` (`me` for own) | scoped | Digital profile with indicators; 404 for missing or forbidden |
| `GET /api/teacher/advisees` | teacher | Assigned students with indicators and warnings |
| `POST /api/imports/grades/preview` | admin | Multipart `file` → cleaning report and planned changes, nothing stored |
| `POST /api/imports/grades/commit` | admin | Same file → rows written in one transaction, import log created |
| `GET /api/imports` | admin | Last 20 imports |

## Key decisions

- **One Next.js application** for UI and API: one deployment, one language, shared types. The separate Python data service from the architecture stays planned; import and cleaning are implemented in TypeScript for the MVP.
- **Access is checked on the server** in every service; the middleware only redirects for convenience. A forbidden profile returns 404, the same as a missing one.
- **Integer arithmetic for GPA** (points in hundredths), half-up rounding only at the end. While writing the accuracy test we found that the original generator used floating-point `round(2)`, which gave a different second decimal in 43 of 300 reference rows (for example 2.585 → 2.58). The generator now uses exact half-up rounding.
- **Preview then commit**: the cleaning is deterministic, so the commit re-cleans the same file instead of storing a temporary upload.
- **Percentiles for the radar**: components have different units (GPA, share, weighted counts), so each axis shows the cohort percentile.
- The grading scale, achievement level weights and risk thresholds are **test values** awaiting supervisor approval.

## Deployment

- **Vercel**: import the repository, Root Directory `apps/web`, add a Neon Postgres database from the Storage tab (it sets `DATABASE_URL` and `DATABASE_URL_UNPOOLED`) and `SESSION_SECRET`. The `vercel-build` script runs migrations and the seed before `next build`.
- **Render** (fallback): `render.yaml` in the repository root creates the web service and a free PostgreSQL database.
- Any Node.js host with PostgreSQL works: set the three environment variables, run `npm ci && npm run setup && npm run build`, start with `npm start`.

## Known limitations

Teacher grade entry, achievement submission with files and confirmation, grading-policy administration, PDF export, localisation, audit history UI, integration and end-to-end tests are not part of this MVP.
