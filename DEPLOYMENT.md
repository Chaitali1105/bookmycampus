# BookMyCampus production deployment checklist

## Recommended topology
- **Frontend:** Vercel project linked to this repository, root directory `frontend-react`.
- **Backend:** persistent Node.js hosting with a public HTTPS URL (for example Render/Railway), root directory `backend`.
- **Database:** managed MySQL server reachable from the backend hosting provider.

## Frontend settings (Vercel)
- Framework preset: Vite
- Root directory: `frontend-react`
- Build command: `npm run build`
- Output directory: `dist`
- Environment variables:
  - `VITE_API_BASE_URL`: publicly reachable HTTPS origin of the backend, without trailing slash
  - `VITE_GOOGLE_CLIENT_ID`: web OAuth Client ID
- The `frontend-react/vercel.json` rewrite handles React Router deep links.
- Set the deployed frontend domain as an authorized JavaScript origin in Google Cloud Console.

## Backend settings (persistent Node hosting)
- Root directory: `backend`
- Install command: `npm install`
- Start command: `npm start`
- Runtime: Node.js 20+ (verify compatibility with dependencies).
- Configure environment variables `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` and optionally `DB_SOCKET_PATH`.
- Provider supplies `PORT`; server reads it automatically.
- Run `database/schema.sql` on the managed MySQL database, check migration/seed safety first.
- Confirm `GET /health` responds over HTTPS and backend can reach MySQL.
- Update backend CORS restrictions for the frontend origin before public release.

## Do not launch publicly until authentication is hardened
Current code is **not safe for untrusted public users**:
1. `backend/routes/auth.js` hard-codes an admin key; replace it with server-only secret configuration and rotate the exposed value.
2. `POST /google-login` accepts self-asserted email/name without server-side Google token verification.
3. Booking/admin routes trust user IDs and role values supplied by the browser. Implement authenticated server-side sessions or JWT verification and authorize against trusted roles.
4. `frontend-react/src/context/AuthContext.jsx` stores identity in sessionStorage only, not an authenticated session.
5. `frontend-react/src/components/CampusMitraAI.jsx` calls Gemini directly from the browser using a `VITE_` API key. Move Gemini calls to a server endpoint to keep the API key secret and apply quota/rate limits.
6. Apply request validation, rate limits, and least-privilege MySQL credentials.

## Smoke test after deployment
- Google login, regular login, sign-up and admin permissions.
- Resource listing, timetable, analytics.
- Create conflicting bookings in parallel; verify only one succeeds.
- Approve/reject as admin; verify no ordinary user can invoke admin API actions.
- Notifications, QR passes, deep links and browser refresh.
- CampusMitra AI against real backend data.
- Mobile UI, HTTPS and API network requests.

**No deployment URL exists merely because these files were committed.** Deployment requires a connected Vercel account, provisioned hosting and MySQL credentials.
