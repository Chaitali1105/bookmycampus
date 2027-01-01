# BookMyCampus

[Open BookMyCampus](https://bookmycampus-three.vercel.app/login) · [Check the API and database](https://bookmycampus-api-sy6x.onrender.com/ready) · [Run locally](#run-locally) · [Restore data](#restore-data) · [Redeploy](#redeploy)

BookMyCampus is a campus facility booking system for classrooms, labs, auditoriums and sports grounds.

## Features

- **Students and faculty** can browse resources, check timetable conflicts, submit requests and track booking status.
- **Administrators** can approve or reject bookings and manage facilities.
- **Approved bookings** include a QR entry pass. Notifications show status updates.
- **CampusMitra** uses resource and timetable data to answer common questions.

## Architecture

The React frontend sends HTTPS requests to an Express API. The API handles authentication, checks booking permissions and stores records in PostgreSQL. Local development also supports MySQL.

| Component | Branch and directory | Known working source |
| --- | --- | --- |
| React + Vite on Vercel | `main` → `frontend-react/` | [97e7533](https://github.com/Chaitali1105/bookmycampus/tree/97e7533a14970960e7c4876c3129469d57ebcb7c/frontend-react) |
| Express on Render | `deploy/render-free` → `backend/` | [7a435ee](https://github.com/Chaitali1105/bookmycampus/tree/7a435eed9576dde9c6c285ddf06da8b4db4fd156/backend) |
| Neon PostgreSQL 17 | `bookmycampus-render` in Singapore | [Schema](https://github.com/Chaitali1105/bookmycampus/blob/7a435eed9576dde9c6c285ddf06da8b4db4fd156/backend/postgres.sql) plus seed rows from `backend/schema.sql` |

The active frontend is in `frontend-react/`. The `frontend/` directory contains the legacy client. Use the backend from `deploy/render-free` for PostgreSQL support. The backend on `main` supports MySQL only.

## Run locally

### Prerequisites

Install [Git](https://git-scm.com/downloads) and [Node.js](https://nodejs.org/) with npm. The reference build used Node **24.22.3** and npm **11.19.1**. Use a supported LTS version for public hosting. If a newer runtime breaks the build, reproduce the reference versions in an isolated environment before upgrading. Keep both `package-lock.json` files and use `npm ci`.

### 1. Download both parts

Run these commands in a new parent folder. The second checkout shares Git history with the first. Keep both folders.

```sh
git clone https://github.com/Chaitali1105/bookmycampus.git
cd bookmycampus
git worktree add --detach ../bookmycampus-api origin/deploy/render-free
node -v
npm -v
```

To reproduce the reference release, run these commands in the fresh clone. Skip them to use the latest branch versions.

```sh
git switch --detach 97e7533a14970960e7c4876c3129469d57ebcb7c
git -C ../bookmycampus-api switch --detach 7a435eed9576dde9c6c285ddf06da8b4db4fd156
```

### 2. Install the backend and generate private keys

From `bookmycampus/` run the following once. The Node command generates three independent random keys and refuses to overwrite an existing `.env`.

```sh
cd ../bookmycampus-api/backend
npm ci
node -e "const fs=require('node:fs'),c=require('node:crypto');fs.writeFileSync('.env',['SESSION_SECRET','ADMIN_SECRET_KEY','FACULTY_SECRET_KEY'].map(k=>k+'='+c.randomBytes(32).toString('hex')).join('\n')+'\n',{flag:'wx',mode:384})"
```

Open `bookmycampus-api/backend/.env` in your editor. Keep the generated lines and append **one** database configuration below. Use a separate development database. The server creates tables and can insert data on startup.

### 3A. Local MySQL without cloud accounts

Install [MySQL Community Server](https://dev.mysql.com/downloads/mysql/) and start it. In MySQL Workbench or `mysql -u root -p`, run this once after replacing the password in both examples with the same unique password.

```sql
CREATE DATABASE bookmycampus CHARACTER SET utf8mb4;
CREATE USER 'campus_app'@'localhost' IDENTIFIED BY 'replace_with_random_password';
GRANT ALL PRIVILEGES ON bookmycampus.* TO 'campus_app'@'localhost';
```

Append to the backend `.env`. Leave `DATABASE_URL` unset because it selects PostgreSQL.

```dotenv
PORT=5000
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=bookmycampus
DB_USER=campus_app
DB_PASSWORD="replace_with_random_password"
```

### 3B. Neon PostgreSQL like the hosted site

Alternatively, create a separate development project in [Neon](https://console.neon.tech/). Choose PostgreSQL 17 if available. Under **Connect**, select the correct branch, database and owner role. Copy the direct connection string with TLS enabled. Replace the entire example URL below, preserving the provider's query parameters.

```dotenv
PORT=5000
DATABASE_URL="postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=require"
```

The PostgreSQL adapter verifies TLS certificates. Keep certificate verification enabled. If you have a backup to restore, [restore it](#restore-data) **before starting the server**.

### 4. Start the API in terminal 1

From `bookmycampus-api/backend/` run

```sh
npm start
```

Open [localhost:5000/ready](http://localhost:5000/ready). On a fresh database expect approximately the following response.

```json
{"connected":true,"resources":19,"timetable":96}
```

The startup code creates missing tables and seeds the sample data when both resources and timetable are empty. **Do not import `database/schema.sql` over existing data.** That older script drops the timetable. Keep the API terminal open.

### 5. Start the website in terminal 2

Open a new terminal in `bookmycampus/` and run

```sh
cd frontend-react
npm ci
```

Create `frontend-react/.env` with this single line for local use.

```dotenv
VITE_API_BASE_URL=http://localhost:5000
```

```sh
npm run dev -- --port 5173 --strictPort
```

Open [localhost:5173/login](http://localhost:5173/login). Use `localhost` and port `5173` exactly because the API checks browser origins. To check the production build, run `npm run build` in `frontend-react/`. Vite writes `dist/`.

### 6. Test a fresh installation

Use your own development database for these checks.

1. Create a student account with an eight-character or longer password. Sign in and open the timetable.
2. Request a sports ground for a future date this year. A second overlapping request should be blocked.
3. In a private window, register an admin with `ADMIN_SECRET_KEY` from the **backend** environment. Select the admin checkbox and enter that key again at login. Faculty registration uses `FACULTY_SECRET_KEY`.
4. Approve the request. Refresh the student view and check the notification and QR pass. Confirm the student cannot approve requests.
5. Ask CampusMitra about labs or a semester timetable. This release uses built-in responses and API data. No Gemini key is needed.

### Restart the development servers

Start MySQL if applicable. Run `npm start` in `bookmycampus-api/backend`, then `npm run dev -- --port 5173 --strictPort` in `bookmycampus/frontend-react`. Stop both with Ctrl+C. Repeat `npm ci` after changing lockfiles or computers. Keep the same database and keys.

## Backups and credentials

Free plans, URLs and accounts can change. Keep an encrypted backup outside the hosting accounts and test recovery periodically.

- Save the GitHub, Render, Neon, Vercel and Google Cloud account recovery information, deployed commit IDs, domain settings, database credentials and backend keys in a password manager. Rotating `SESSION_SECRET` signs everyone out. Changing the admin key changes what existing admins must enter.
- From `bookmycampus/` run `git fetch --all --tags`, then `git branch archive-api-7a435ee 7a435eed9576dde9c6c285ddf06da8b4db4fd156` once to preserve the API revision as a local branch. Run `git bundle create ../bookmycampus.bundle --all`. Verify with `git bundle verify ../bookmycampus.bundle`. To restore the source from the bundle, run `git clone bookmycampus.bundle bookmycampus` and use the pinned backend commit instead of `origin/deploy/render-free` in the worktree command.
- Git contains neither live records nor private environment files. Never commit credentials, database exports or `.env` files. All `VITE_` values are visible in the browser.

## Restore data

A new installation seeds sample resources and timetable entries. Restoring accounts and bookings requires the original database or a backup. Restore the database first, then start the API and verify the frontend.

For the hosted PostgreSQL database, install PostgreSQL client tools at least as new as the source server. Use the direct host, database and role from Neon. Run these commands **outside the repository**. Replace the uppercase placeholders. Enter passwords at the prompt. Give each backup a unique date.

```sh
pg_dump -W -Fc --no-owner --no-acl -d "host=SOURCE_HOST dbname=SOURCE_DB user=SOURCE_USER sslmode=verify-full" -f campus-YYYY-MM-DD.dump
pg_restore --list campus-YYYY-MM-DD.dump
```

Create a **new empty** PostgreSQL database. Restore into it while the app is disconnected.

```sh
pg_restore -W --exit-on-error --single-transaction --no-owner --no-acl -d "host=NEW_HOST dbname=NEW_DB user=NEW_USER sslmode=verify-full" campus-YYYY-MM-DD.dump
```

If the client needs a CA file, configure `sslrootcert` with the trusted CA bundle. Verify user, booking, resource and timetable counts against the source before changing `DATABASE_URL`. Keep the old database available until the replacement is verified.

For local MySQL use `mysqldump -u campus_app -p --single-transaction --result-file=campus.sql bookmycampus`. To restore, create a new empty database, select it in MySQL Workbench and run the export there. Grant the app user access and change `DB_NAME`. MySQL dumps need conversion before use with PostgreSQL.

## Redeploy

1. **Database** — Recover the original Neon project or create a replacement and restore the backup. Check current plan limits, inactivity rules and pricing before provisioning. Keep the direct connection string private.
2. **API** — In [Render](https://dashboard.render.com/), create a Node web service from this repository. Use the settings below. Add `DATABASE_URL`, `SESSION_SECRET`, `ADMIN_SECRET_KEY` and `FACULTY_SECRET_KEY` as private environment variables. Restore existing production keys or generate new independent values. Let Render assign `PORT`. The standard `render.yaml` targets MySQL. For Neon, use the manual settings below or review `render-neon.yaml` on the deployment branch.
3. **Verify the API** — Open `https://YOUR-API-HOST/ready` and check the counts. An HTTP 200 from `/health` alone can mean the process is waiting for configuration.
4. **Frontend** — In [Vercel](https://vercel.com/dashboard), import the repository with the settings below. Set `VITE_API_BASE_URL` to the HTTPS API origin without a trailing slash or `/api`. Rebuild after any Vite environment change. Keep `frontend-react/vercel.json` for direct links such as `/login`.
5. **New domain** — Add the exact frontend origin to the CORS list in `backend/server.js` on `deploy/render-free` and redeploy Render. Update Google OAuth origins too. Retest sign-in and deep links in a fresh browser window.

| Setting | Render API | Vercel website |
| --- | --- | --- |
| Branch | `deploy/render-free` | `main` |
| Root | `backend` | `frontend-react` |
| Install/build | `npm ci --omit=dev` | `npm ci` then `npm run build` |
| Start or output | `node start-render.js` | Vite, `dist` |
| Health or preview | `/ready` | `/login` |

Render auto-deploy was disabled for this setup. After a backend change, use **Manual Deploy → Deploy latest commit** and check the deployed SHA. Verify Vercel's production deployment separately. For alternative hosting, use a Node host with HTTPS, a static host with SPA rewrites to `index.html`, and a compatible database.

### Optional Google login

Email and password work independently. For Google sign-in, create or recover a Web OAuth client in [Google Cloud](https://console.cloud.google.com/). Authorize `http://localhost:5173` and the exact production frontend origin. Configure the consent screen and test users as needed. Set `VITE_GOOGLE_CLIENT_ID` in Vercel and the local frontend environment. If replacing the client, update the matching audience check in `backend/routes/auth.js` on the backend branch. Redeploy both sides and test the popup. Never place an OAuth client secret in Vite.

## Troubleshooting

Open [the API readiness endpoint](https://bookmycampus-api-sy6x.onrender.com/ready) and check for `"connected":true`. If the service is waking from inactivity, wait a minute and retry.

| Symptom | What to check |
| --- | --- |
| Website loads but login fails | Visit `/ready` first. In browser Network tools, confirm the login request targets the current backend's `/login` route. Rebuild Vercel if the address is stale. |
| `503` or `awaiting_database` | Verify Render variables, database availability, TLS and startup logs. Confirm the PostgreSQL branch is deployed. |
| `401` on `/resources` | Expected without a session. Sign in again after an expired token or key change. |
| `403` when registering | Check the selected role and its invitation key. Students require no key. |
| Browser reports CORS | Match scheme, hostname and port exactly in the API's allowed origins. Restart the API. |
| Empty account history | Check the database, project and branch before registering again. Restore a backup if needed. |
| Dependency or native bcrypt error | Check `node -v` and `npm -v`, use the pinned release and run `npm ci` in the correct folder. Avoid copying `node_modules` between machines. |

## API quick reference

Routes are relative to the API origin. Protected requests use `Authorization: Bearer <token>`. Never share session tokens.

| Purpose | Routes |
| --- | --- |
| Status | `GET /health`, `GET /ready` |
| Authentication | `POST /register`, `POST /login`, `POST /google-login` |
| Browse | `GET /resources`, `GET /timetable`, `GET /notifications` |
| Bookings | `GET /bookings`, `POST /bookings`, `PUT /bookings/:id/withdraw` |
| Admin review | `PUT /bookings/:id/approve`, `PUT /bookings/:id/reject` |

## 🤝 Contributing

Contributions are welcome. Start from the branch for the component you are changing.

1. **Fork** the repository
2. **Create** a feature branch: `git checkout -b feature/amazing-feature`
3. **Commit** your changes: `git commit -m 'Add amazing feature'`
4. **Push** to the branch: `git push origin feature/amazing-feature`
5. **Open** a Pull Request

---

## 👩‍💻 Author

**Chaitali** — [GitHub @Chaitali1105](https://github.com/Chaitali1105)
