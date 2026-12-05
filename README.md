# Tazgo (frontend)

Rural hyperlocal marketplace: React + Vite frontend (Customer, Seller, Admin portals).

The API lives in a separate project, `Tazgo/backend` (Express + Drizzle + Neon Postgres +
Better Auth). In development the Vite server forwards every `/api` request to it, so the
browser talks to one origin and the login cookie works without extra setup.

## Project Structure

```text
frontend/
├── src/                  # React app
│   ├── contexts/         # App state; AuthContext wraps the Better Auth client
│   ├── features/auth/    # Login (email / Google; mobile OTP when switched on), sign-up, phone verification
│   └── lib/authClient.ts # Better Auth browser client
├── public/               # Static public assets
├── docs/                 # Database & architecture documentation
├── vite.config.ts        # Dev server on port 3000, /api proxied to the backend
└── package.json
```

## Quick Start

Start the backend first (port 4000), then the frontend:

```bash
cd ../backend && npm run dev     # http://localhost:4000
cd ../frontend && npm install && npm run dev   # http://localhost:3000
```

Set `API_PROXY_TARGET` to point the proxy at a backend on another address.

## Sign-in

- **Email + password**: email password-reset links and email-change confirmations are sent by the
  provider configured in `backend/.env` (Mailjet is the currently implemented provider).
- **Google** once `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` are set in `backend/.env`.
- **Mobile OTP is off** until an SMS provider is connected: the mobile number is saved without a code
  (at sign-up or in Profile). Set `PHONE_OTP_ENABLED=1` in `backend/.env` to bring back mobile OTP
  sign-in and verification; in development the code is then printed in the backend terminal
  (`[auth] OTP for +91...`), and accounts without a verified mobile number are asked to verify one.

## Checks

```bash
npm run lint    # TypeScript
npm run build   # production build
```
