# ClinicEase

Online clinic appointment booking system (Software Engineering Lab — Track B).

## Structure

```
backend/    Node.js + Express REST API
frontend/   React (Vite) single-page app
docs/       SRS and diagrams
docker-compose.yml   PostgreSQL + backend for local development
```

## Run with Docker (database + backend)

Requires Docker Desktop.

```
cp .env.example .env          # then edit the values
docker compose up --build
```

The backend applies database migrations when it starts. Load the demo data once:

```
docker compose exec backend npm run db:seed
```

API: http://localhost:5000/api/health → `{"status":"ok"}`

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

Lint (in `backend/` or `frontend/`): `npm run lint`
