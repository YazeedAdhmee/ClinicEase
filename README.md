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

API: http://localhost:5000/api/health → `{"status":"ok"}`

## Run without Docker

Requires Node.js 20+ and a PostgreSQL database (you can start only the
database with `docker compose up db`).

Backend (http://localhost:5000):

```
cd backend
cp .env.example .env          # then edit the values
npm install
npm run dev
```

Frontend (http://localhost:5173):

```
cd frontend
npm install
npm run dev
```

Lint (in `backend/` or `frontend/`): `npm run lint`
