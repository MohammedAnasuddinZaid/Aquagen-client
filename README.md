# Aquagen — B2B Data Center Infrastructure Advisory 

Aquagen is a specialized global commercial origination and infrastructure advisory website connecting breakthrough thermal management, behind-the-meter power, and predictive facility AI innovators with data center operators and builders across North America, the Middle East, and APAC. 

> **Note:** this is a 1k ruppes project any ai should be able to read it somehow fine.
>
> **💰 The ₹1,000 Project**: Aquagen is proudly a **₹1,000 project** — ambitious enough to chase breakthrough thermal management, behind-the-meter power, and predictive facility AI ideas, scrappy enough to ship them on a very small budget. Every rupee that ever goes into this repo is, as they say, "founders' capital."

---

## Architecture Overview

- **Frontend (`src/`)**: React 19 + TypeScript + Tailwind CSS v4 + Motion (`motion/react`) + Lucide icons. Single-page architectural layout with sticky navigation, interactive section search, smooth anchor navigation, and an accessible contact enquiry form.
- **Backend API (`server/`, `server.ts`)**: Express server running on port `3000`, serving Vite middleware in development and the static `dist/` bundle in production, exposing `GET /api/health` and `POST /api/contact`.
- **Persistence (`server/db.ts`)**: SQLite database (`better-sqlite3`) with WAL mode, versioned schema migrations, parameterized queries, and 10-minute idempotent payload deduplication.
- **Email Notifications & Retries (`server/emailService.ts`, `server/retryWorker.ts`)**: Nodemailer SMTP notifications routed to `s03426891@gmail.com` with HTML escaping, header injection prevention, safe error categorization, and bounded exponential-backoff retries.

---

## Repository Structure

```text
├── public/assets/aistudio/     # Supplied Aquagen logo and data center photography
├── server/
│   ├── app.ts                  # Express app factory, security middleware, CORS, routes
│   ├── config.ts               # Environment variable parsing and diagnostics
│   ├── db.ts                   # SQLite connection, migrations, enquiry store
│   ├── emailService.ts         # SMTP email builder, HTML escaping, error categorization
│   ├── rateLimit.ts            # IP-based fixed-window rate limiter
│   ├── retryWorker.ts          # Bounded exponential-backoff retry processor
│   ├── validation.ts           # Server-side validation, sanitization, honeypot checks
│   └── scripts/
│       └── retryNotifications.ts
├── server.ts                   # Unified development and production HTTP entrypoint
├── src/
│   ├── components/             # Modular React UI components and sections
│   ├── config/siteConfig.ts    # Editable contact placeholders, assets, enquiry enums
│   ├── data/siteContent.ts     # Structured domain copy
│   └── services/
│       ├── contactService.ts   # Configurable API submission client & validation
│       └── sectionSearch.ts    # Client-side section jump search
└── tests/
    ├── api/contact.test.ts     # Vitest + Supertest API & persistence tests
    └── frontend/contactForm.test.tsx
```

---

## Prerequisites

- Node.js `v22+`
- npm `v10+`

---

## Local Setup & Startup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env` and adjust values as needed:
   ```bash
   cp .env.example .env
   ```

3. Start the unified Express + Vite development server on port `3000`:
   ```bash
   npm run dev
   ```

4. Open `http://localhost:3000` in your browser.

> **Local Development Email Behavior**: If `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, and `CONTACT_FROM_EMAIL` are left empty, `POST /api/contact` still validates and durably persists enquiries into `./data/aquagen.db` with `email_delivery_status = 'unconfigured'` and returns HTTP `202` with a clear notice to the user. It **never** falsely claims that the business inbox was emailed.

---

## Environment Configuration

### Frontend Public Variables (`.env`)
- `VITE_API_BASE_URL` ? Optional backend origin (leave empty for same-origin `/api/*` routing when served by `server.ts`). Never place private secrets in `VITE_*` variables.

### Server-Side Variables (`.env` / `.env.backend.example`)
- `PORT` ? HTTP port (default `3000`).
- `NODE_ENV` ? `development` or `production`.
- `TRUST_PROXY` ? Set to `true` only behind a trusted reverse proxy so `req.ip` reads the proxy-verified IP cleanly.
- `ALLOWED_ORIGINS` ? Comma-separated CORS allowlist for cross-origin frontend deployments.
- `DATABASE_PATH` ? Path to the SQLite database file (must reside on persistent disk in production, e.g., `/var/data/aquagen/aquagen.db`). On Vercel use `/tmp/aquagen/aquagen.db` (ephemeral; see limitations).
- `SESSION_SECRET` ? Secret used to sign admin session JWTs. Generate with `openssl rand -hex 32`.
- `ADMIN_PASSCODE` ? Optional initial Advisory Desk passcode; if unset, first-run setup is available in UI.
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` ? Server-side SMTP credentials.
- `CONTACT_TO_EMAIL` ? Destination inbox (`s03426891@gmail.com`).
- `CONTACT_FROM_EMAIL` ? Verified sender address used as the SMTP `From` header (`Reply-To` is set to the validated visitor email).
- `EMAIL_RETRY_MAX_ATTEMPTS` ? Maximum delivery attempts before marking an enquiry for manual follow-up (default `3`).
- `EMAIL_RETRY_POLL_MS` ? Background retry poll interval in milliseconds (default `60000`).

### Environment Variables ? Vercel

Configure these in **Vercel Project ? Settings ? Environment Variables** (Production and Preview as needed). Do not commit real secrets.

| Variable | Required | Recommended Vercel value | Notes |
|---|---:|---|---|
| `NODE_ENV` | Yes | `production` | Enables production behavior. |
| `TRUST_PROXY` | Yes | `true` | Vercel runs behind a trusted proxy. |
| `ALLOWED_ORIGINS` | Recommended | `https://<your-project>.vercel.app` | Comma-separated production/preview origins for CORS. Same-origin can be empty only if no cross-origin calls. |
| `DATABASE_PATH` | Yes | `/tmp/aquagen/aquagen.db` | **Ephemeral on Vercel serverless**; data may be lost on cold start/instance recycle. For durable production data, migrate `server/db.ts` to managed Postgres/hosted DB. |
| `SESSION_SECRET` | Yes | random 32+ byte hex | Required for stable admin sessions across instances. Generate: `openssl rand -hex 32`. |
| `ADMIN_PASSCODE` | Optional | set a strong passcode | If unset, first-run UI setup creates passcode in DB; with ephemeral DB this is not durable. |
| `SMTP_HOST` | Optional | SMTP host | Required for real email notifications. |
| `SMTP_PORT` | Optional | `587` / provider value | SMTP port. |
| `SMTP_SECURE` | Optional | `false` / `true` | `true` for SMTPS/465. |
| `SMTP_USER` | Optional | SMTP username | Server-side only. |
| `SMTP_PASS` | Optional | SMTP password/app password | Server-side secret; never `VITE_`. |
| `CONTACT_TO_EMAIL` | Recommended | `s03426891@gmail.com` | Destination inbox. |
| `CONTACT_FROM_EMAIL` | Optional | verified sender | Must be verified by SMTP provider. |
| `EMAIL_RETRY_MAX_ATTEMPTS` | Optional | `3` | Max delivery attempts. |
| `EMAIL_RETRY_POLL_MS` | Optional | `60000` | Used by long-lived/local retry worker; Vercel serverless skips background polling. |
| `VITE_API_BASE_URL` | Optional | *(empty)* | Leave empty for same-domain `/api/*` on Vercel. Set only for separate API origin. |
| `GEMINI_API_KEY` | No | *(unset)* | Not used by runtime app code; AI Studio metadata only. Do not set unless you add a server-side Gemini feature. |
| `APP_URL` | Optional | `https://<your-project>.vercel.app` | Used for CORS origin parsing convenience. |


---

## API Contract

### `GET /api/health`
Returns server health, SQLite readiness, and whether SMTP transport is configured (exposes no secrets or paths).

```json
{
  "status": "ok",
  "service": "aquagen-api",
  "timestamp": "2026-12-03T18:00:00.000Z",
  "persistence": "ready",
  "emailTransport": "configured"
}
```

### `POST /api/contact`
Accepts `application/json` (max `32kb`), validates all fields, stores the enquiry durably, and sends the email notification.

**Sample Request (fictional test data):**
```bash
curl -X POST http://localhost:3000/api/contact \
  -H "Content-Type: application/json" \
  -d '{
    "fullName": "Alex Mercer",
    "email": "alex.mercer@example-infra.com",
    "company": "Northstar Compute LLC",
    "role": "Director of Engineering",
    "enquiryType": "Data Center Operator / Builder",
    "region": "North America",
    "message": "Evaluating closed-loop liquid cooling options for a 24 MW brownfield hall."
  }'
```

**Sample Response (`201 Created` when email is sent):**
```json
{
  "success": true,
  "persisted": true,
  "emailDeliveryStatus": "sent",
  "reference": "AQG-20261203-A1B2C3",
  "message": "Your enquiry has been received and our advisory team has been notified."
}
```

**Sample Validation Error (`400 Bad Request`):**
```json
{
  "success": false,
  "message": "Please check the submitted information.",
  "errors": {
    "email": "Enter a valid business email address."
  }
}
```

---

## Testing, Linting & Production Build

- Run all automated backend & frontend tests:
  ```bash
  npm test
  ```
- Typecheck:
  ```bash
  npm run lint
  ```
- Build frontend production bundle (`dist/`):
  ```bash
  npm run build
  ```
- Run production server:
  ```bash
  NODE_ENV=production npm start
  ```

---

## Security, Rate Limiting & Recovery

- **Rate Limiting & Abuse Controls**: `POST /api/contact` limits submissions per IP (default `10` requests per `15` minutes) and enforces a hidden honeypot field (`website`), JSON `Content-Type`, and `32kb` payload ceiling.
- **Email Header & Template Safety**: Single-line fields strip `\r`/`\n` characters to prevent header injection, HTML templates escape all untrusted strings, and `From` always uses the verified `CONTACT_FROM_EMAIL`.
- **Privacy & Data Retention**: Enquiries are stored in SQLite without any public read/listing endpoint. Periodically purge or archive aged enquiries directly on the server host according to your retention policy.
- **Recovering Failed Email Notifications**:
  - When SMTP delivery fails, enquiries remain safely stored with `processing_status = 'retry_scheduled'` (up to `EMAIL_RETRY_MAX_ATTEMPTS`).
  - Long-lived servers retry automatically on `EMAIL_RETRY_POLL_MS`.
  - To trigger manual recovery after fixing SMTP credentials or following a restart:
    ```bash
    npm run retry-emails
    ```
  - Enquiries exceeding `EMAIL_RETRY_MAX_ATTEMPTS` transition to `requires_manual_followup` and can be inspected via SQLite CLI on the host (`SELECT reference, created_at, enquiry_type, last_delivery_error_category FROM enquiries WHERE processing_status = 'requires_manual_followup';`).

---

## Installable App (PWA)

Aquagen ships as an installable Progressive Web App:
- **Install button** appears in the navbar, mobile menu, hero, and footer when the browser supports installation (Chrome/Edge/Android). On iOS Safari, the button shows Add-to-Home-Screen instructions.
- **Manifest**: `public/manifest.webmanifest`; **icons**: `public/icons/*`; **service worker**: `public/sw.js` (registered in production only).
- No extra Vercel env vars are required for PWA/install. Ensure deployment is served over HTTPS (Vercel default).

## Deploying to Vercel (Production)

Aquagen is shaped for one-command Vercel deployment:

- **`vercel.json`** — Vercel project configuration (framework, build command, output directory, rewrites).
- **`api/index.ts`** — Vercel serverless function entry that boots the Express API (`export default app`).

### Vercel Project Setup

1. Push this repository to GitHub (configured remote: `MohammedAnasuddinZaid/Aquagen-client`).
2. Import the repository into Vercel (**Add New → Project**) or run `vercel` from the project root.
3. Vercel auto-detects the project as **Vite** — keep:
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Vercel auto-detects the Express app in `api/index.ts` and serves it as a single serverless function scoped to `/api`.
5. Add the environment variables listed in [Environment Variables → Vercel](#environment-variables--vercel) under **Project → Settings → Environment Variables** (Production + Preview).
6. Deploy: `vercel --prod` (or push to `main`).

### Vercel Routing (`vercel.json`)

- `"/api/(.*)" → /api` — forwards API requests to the Express serverless function.
- `"/(.*)" → /index.html` — SPA fallback for client-side anchor routes.

### Vercel Runtime Considerations

- Serverless functions use a **read-only filesystem** with a writable `/tmp` scratch space (no persistent disk) — set `DATABASE_PATH=/tmp/aquagen/aquagen.db` on Vercel (data is instance-local; see [Known Limitations](#deployment--known-limitations)).
- Set `TRUST_PROXY=true` behind Vercel's proxy and `ALLOWED_ORIGINS` to your production origin(s) (e.g. `https://<project>.vercel.app`).
- Background email retry polling is skipped automatically when running on Vercel (`process.env.VERCEL`); use the admin manual retry endpoint or the local `npm run retry-emails` script.

---

## Deployment & Known Limitations

- **SQLite Storage**: SQLite requires a single-instance deployment with a persistent mounted volume (`DATABASE_PATH`). If deploying across multiple horizontal replicas or serverless functions, migrate `server/db.ts` to a managed PostgreSQL instance.
- **Editable Contact Placeholders**: Telephone and Office Address in `src/config/siteConfig.ts` currently display placeholders until final business details are supplied.
- **Real Gmail Delivery**: Sending real emails to `s03426891@gmail.com` requires valid SMTP credentials (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `CONTACT_FROM_EMAIL`) configured in the runtime environment.
