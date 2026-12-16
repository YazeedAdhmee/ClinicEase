# ClinicEase

Online clinic appointment booking system (Software Engineering Lab — Track B).

## Structure

```
backend/    Node.js + Express REST API
frontend/   React (Vite) single-page app
docs/       SRS and diagrams
docker-compose.yml   PostgreSQL + backend + frontend for local use
```

## Run with Docker (database + backend + frontend)

Requires Docker Desktop.

```
cp .env.example .env          # then edit the values
docker compose up --build
```

The backend applies database migrations when it starts. Load the demo data once:

```
docker compose exec backend npm run db:seed
```

- App: http://localhost:8080
- API: http://localhost:5000/api/health → `{"status":"ok"}`

The images are multi-stage production builds (`backend/Dockerfile`, `frontend/Dockerfile`).
Secrets (`POSTGRES_PASSWORD`, `JWT_SECRET`) are only in your local `.env`, which is git-ignored.

## Run without Docker

Requires Node.js 20+ and a PostgreSQL database (you can start only the
database with `docker compose up db`).

Backend (http://localhost:5000):

```
cd backend
cp .env.example .env          # then edit the values
npm install
npm run db:migrate            # create the tables
npm run db:seed               # demo data (deletes existing rows)
npm run dev
```

Frontend (http://localhost:5173):

```
cd frontend
npm install
npm run dev
```

## Demo accounts (from the seed)

| Role | Email | Password |
| --- | --- | --- |
| Admin | admin@clinicease.test | Admin123! |
| Doctor | doctor1@clinicease.test (also doctor2, doctor3) | Doctor123! |
| Patient | patient@clinicease.test | Patient123! |

## API documentation

Swagger UI: http://localhost:5000/api/docs (source: `backend/src/docs/openapi.yaml`).
Click **Authorize** and paste a token from `POST /auth/login` to try protected endpoints.

## Tests

Run in `backend/`:

```
npm run test:unit          # unit tests: business rules with mocked repositories (no database)
npm run test:integration   # integration tests: real HTTP requests against the test database
npm test                   # both
```

Integration tests need `TEST_DATABASE_URL` in `backend/.env` (a separate, empty database;
**all its rows are deleted by the tests**). With Docker Compose the database
`clinicease_test` is created automatically the first time the `db` container starts
(if you created the volume earlier, run `docker compose down -v` once to recreate it).
The tests apply the migrations to it themselves.

Lint (in `backend/` or `frontend/`): `npm run lint`

## Continuous integration

`.github/workflows/ci.yml` runs on every push and pull request to `main`:
backend lint + unit tests + integration tests (with a PostgreSQL service), frontend lint + build.
After a push to `main` passes, it triggers the Render deploy hook stored in the GitHub secret `RENDER_DEPLOY_HOOK`.

## Deployment

The live version runs on Render (PostgreSQL + Docker web service + static site, all HTTPS).
Step-by-step instructions: [DEPLOY.md](DEPLOY.md).
