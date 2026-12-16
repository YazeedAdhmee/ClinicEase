# ClinicEase

Online clinic appointment booking system (Software Engineering Lab — Track B).

## Structure

```
backend/    Node.js + Express REST API
frontend/   React (Vite) single-page app
docs/       SRS and diagrams
```

## Run locally

Requires Node.js 20+.

Backend (http://localhost:5000):

```
cd backend
npm install
npm run dev
```

Check it works: open http://localhost:5000/api/health → `{"status":"ok"}`

Frontend (http://localhost:5173):

```
cd frontend
npm install
npm run dev
```

Lint (in `backend/` or `frontend/`): `npm run lint`
