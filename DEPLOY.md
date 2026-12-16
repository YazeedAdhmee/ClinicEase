# Deploying ClinicEase on Render

This guide puts the **database, backend and frontend** online with HTTPS on [Render](https://render.com).
After setup, every merge to `main` that passes CI is deployed automatically by GitHub Actions
(`.github/workflows/ci.yml`, job `deploy`).

Result:

| Part | Render service | Example address |
| --- | --- | --- |
| Database | PostgreSQL | (internal only) |
| Backend API | Web Service (Docker) | `https://clinicease-api.onrender.com` |
| Frontend | Static Site | `https://clinicease.onrender.com` |

Your real addresses depend on the names you choose. Replace the examples below with them.

---

## 0. Before you start

- A Render account (sign up with GitHub: <https://dashboard.render.com>).
- The code merged to `main` on GitHub (`YazeedAdhmee/ClinicEase`), with CI passing.
- Node.js installed on your computer (only for step 3, loading the demo data).

---

## 1. Create the PostgreSQL database

1. Render dashboard → **New +** → **PostgreSQL**.
2. Fill in:
   - **Name:** `clinicease-db`
   - **Database:** `clinicease`
   - **User:** `clinicease`
   - **Region:** pick one close to you (e.g. *Frankfurt*). **Use the same region for all three services.**
   - **Plan:** *Free* (free databases are deleted after a limited time; check Render's current limits and create it close to the demo date).
3. Click **Create Database** and wait until the status is *Available*.
4. On the database page, under **Connections**, copy:
   - **Internal Database URL** → used by the backend (step 2).
   - **External Database URL** → used from your computer to load the demo data (step 3).

---

## 2. Create the backend (Web Service with Docker)

1. **New +** → **Web Service** → connect the GitHub repository `ClinicEase`.
2. Fill in:
   - **Name:** `clinicease-api`
   - **Region:** same as the database
   - **Branch:** `main`
   - **Root Directory:** `backend`
   - **Language / Runtime:** *Docker* (Render finds `backend/Dockerfile`)
   - **Instance Type:** *Free*
3. **Environment Variables** (Advanced → Add Environment Variable):

   | Key | Value |
   | --- | --- |
   | `DATABASE_URL` | the **Internal Database URL** from step 1 |
   | `JWT_SECRET` | a long random string (see below) |
   | `CORS_ORIGIN` | leave empty for now; set it in step 5 |

   Create a strong `JWT_SECRET` on your computer:
   ```
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```
   Do **not** set `PORT`: Render sets it, and the server reads it.
4. **Health Check Path:** `/api/health`
5. Click **Create Web Service**. The first deploy builds the Docker image, runs
   `prisma migrate deploy` (creates the tables) and starts the API.
6. When it is *Live*, open `https://clinicease-api.onrender.com/api/health` → `{"status":"ok"}`.
7. **Turn off Render's own auto-deploy** (CI deploys instead):
   Settings → **Build & Deploy** → **Auto-Deploy** → *Off*.
8. Copy the **Deploy Hook** URL: Settings → **Deploy Hook** → copy. Keep it secret.

---

## 3. Load the demo data (seed)

The tables are empty after the first deploy. Run the seed **once** from your computer,
pointing to the **External Database URL**:

PowerShell (Windows):
```
cd backend
npm install
$env:DATABASE_URL="<External Database URL>"
npm run db:seed
Remove-Item Env:DATABASE_URL
```

macOS / Linux / Git Bash:
```
cd backend
npm install
DATABASE_URL="<External Database URL>" npm run db:seed
```

Expected output: `Seed finished: 1 admin, 3 doctors, 1 patient, 4 services.`
If the connection is refused because of SSL, add `?sslmode=require` to the end of the URL.

> The seed **deletes all existing rows** first. Run it only on a new database.

---

## 4. Create the frontend (Static Site)

1. **New +** → **Static Site** → same GitHub repository.
2. Fill in:
   - **Name:** `clinicease`
   - **Branch:** `main`
   - **Root Directory:** `frontend`
   - **Build Command:** `npm ci && npm run build`
   - **Publish Directory:** `dist`
3. **Environment Variable:**

   | Key | Value |
   | --- | --- |
   | `VITE_API_URL` | `https://clinicease-api.onrender.com/api` (your backend address + `/api`) |

4. Click **Create Static Site**.
5. **Redirects/Rewrites** (left menu) → **Add Rule**:
   - Source: `/*`  Destination: `/index.html`  Action: **Rewrite**

   (Without this rule, refreshing a page such as `/my-appointments` gives "Not Found".)
6. Turn off auto-deploy: Settings → **Build & Deploy** → **Auto-Deploy** → *Off*.
7. Copy the static site's **Deploy Hook** URL (Settings → Deploy Hook).

---

## 5. Allow the frontend to call the backend (CORS)

1. Open the backend service `clinicease-api` → **Environment**.
2. Set `CORS_ORIGIN` = the frontend address **without a trailing slash**, e.g.
   `https://clinicease.onrender.com`
3. **Save Changes** → the backend redeploys.

---

## 6. Connect GitHub Actions to Render (automatic deploy from `main`)

1. GitHub → repository → **Settings** → **Secrets and variables** → **Actions** → **New repository secret**.
2. Add:

   | Name | Value |
   | --- | --- |
   | `RENDER_DEPLOY_HOOK` | backend Deploy Hook URL (step 2.8) |
   | `RENDER_FRONTEND_DEPLOY_HOOK` | static site Deploy Hook URL (step 4.7) |

3. From now on, when a pull request is merged into `main`:
   CI runs lint + unit + integration tests → if all pass, the `deploy` job calls both hooks →
   Render rebuilds and publishes the new version.

---

## 7. Check the deployment

1. `https://clinicease-api.onrender.com/api/health` → `{"status":"ok"}`
2. Open `https://clinicease.onrender.com`:
   - log in as `patient@clinicease.test` / `Patient123!` → book an appointment;
   - log in as `doctor1@clinicease.test` / `Doctor123!` → see it in *My schedule*;
   - log in as `admin@clinicease.test` / `Admin123!` → manage doctors, see the report.
3. GitHub → **Actions** → the last run on `main` shows the `deploy` job in green.

## Notes

- **Free web services sleep** after about 15 minutes without traffic. The first request after that takes up to a minute. Open the site a few minutes before the demo.
- **HTTPS** is provided by Render automatically for `*.onrender.com` addresses.
- **Secrets** (`DATABASE_URL`, `JWT_SECRET`, deploy hooks) live only in Render and GitHub settings, never in the repository.
- **Change the demo passwords** if the site stays online after the course.
