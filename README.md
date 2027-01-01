# Cyber Command Center

A self-directed cybersecurity training platform with progress tracking, study timer, notes, guest mode, and optional synced accounts through a self-hosted backend.

[Dashboard screenshot](screenshots/02-dashboard.png) · [MDP Studio project overview](https://mdpstudio.com.au/projects/cybersecurity-study-roadmap/)

## Screenshots

### Login & Guest Access

Google OAuth, email/password, or skip straight to guest mode. Guest progress saves to your browser automatically.

![Login](screenshots/01-login.png)

### Dashboard

Track 49 tasks across 6 phases. Stats update in real time: progress percentage, tasks completed, planned hours, and logged study time.
The dashboard also includes a lightweight simulation-risk panel for logging tabletop or lab drill outcomes without sending phishing campaigns.
It now includes an assessment-drill panel with ATT&CK/NIST-mapped rubrics, per-drill attempt history, evidence-quality bands, and first-to-latest outcome deltas so hands-on improvement can be measured without storing raw lab evidence.

![Dashboard](screenshots/02-dashboard.png)

### Task Tracking

Expand any phase to see modules and tasks. Check off completed work, open external lab links, and attach notes.

![Tasks](screenshots/05-tasks.png)

### Study Timer

Start, pause, and stop a timer with session labels. Completed sessions log to your training history with daily breakdowns, cumulative hours, and streak tracking.

![Study Timer](screenshots/03-timer.png)

### Training Log

Daily breakdown of study sessions with dates, labels, durations, and streak counter.

![Training Log](screenshots/04-training-log.png)

## Quick Start

Leave `VITE_C3_API_URL` empty to open the guest dashboard directly. This build hides sign-in and saves progress in the current browser profile. Export a copy before clearing site data.

```bash
cp .env.example .env
npm install
npm run dev
```

If `VITE_C3_API_URL` is empty, the app runs in guest-only mode. Signed-in sync uses the self-hosted API and Postgres stack documented in [`docs/self-hosted-backend.md`](docs/self-hosted-backend.md).

## Deploy

**Frontend:** The hosted demo is offline. The screenshots above show the guest experience. Build with `VITE_C3_API_URL=https://c3-api.mdpstudio.com.au` only after the remote API passes health, migration, backup, and smoke tests.

The shared deployment runbook describes the previous Coolify host. [`deploy/nginx.coolify.conf`](deploy/nginx.coolify.conf) is the canonical nginx configuration for that path and mirrors the repository's CSP and security headers. Its HTML cache policy includes `no-transform` so an edge proxy cannot inject scripts outside the reviewed CSP. Do not replace it with a generic static-site config.

**Search readiness:** `public/robots.txt` and `public/sitemap.xml` publish the canonical `https://c3.mdpstudio.com.au` URLs for the dashboard, privacy, terms, and security pages.
The frontend includes pages at `/roadmap` and `/soc-checklist` so the project can rank for student and junior analyst learning searches, not only branded app queries.

**Backend:** run `docker-compose.remote.yml` on the remote PC. It starts the Fastify API, a private Postgres container, and a scheduled backup container. Postgres must stay off the public internet.

**Frontend Docker preview:**

```bash
docker build --build-arg VITE_C3_API_URL=https://c3-api.mdpstudio.com.au -t cyber-command .
docker run -p 3000:3000 cyber-command
```

## Features

- **Zero-friction guest mode** - works without any backend; progress is saved to localStorage.
- **Google OAuth + email auth** - sign up, log in, and reset password through the self-hosted API.
- **Optional authenticator MFA** - email/password accounts can require a 6-digit code at login and for high-risk account deletion. TOTP secrets use a versioned AES-256-GCM envelope at rest, with a fail-closed key-ring rotation workflow.
- **6-phase curriculum** - structured cybersecurity training across foundations, SOC, offense, forensics, governance, and certification prep.
- **Real-time progress tracking** - synced across devices for signed-in users, local-only for guests.
- **Study timer** - start, pause, and stop with labeled session logging.
- **Training log** - daily breakdown, streak counter, and cumulative hours.
- **Simulation-risk tracking** - log phishing, social-engineering, credential-hygiene, and incident-response drill outcomes with a compact risk trend.
- **Assessment drills** - score ATT&CK/NIST-mapped hands-on exercises, including phishing-alert investigation, and review attempts, rubric dimensions, evidence-quality bands, and first-to-latest improvement as compact metadata.
- **Per-task notes** - keep commands, flags, findings, and reminders inline.
- **Server-side access control** - each API request is scoped to the signed-in user.
- **Account security and privacy controls** - enable MFA, export data, or delete the account from the dashboard.

## Tech Stack

- **Frontend:** React 18, Vite, custom dark terminal aesthetic.
- **Backend:** Fastify API, PostgreSQL, secure cookies, CSRF checks, Google OAuth, password reset, optional TOTP MFA, CSP reporting.
- **Deployment:** Coolify/nginx frontend, remote Docker backend, and Cloudflare routing; the former Netlify frontend remains a rollback path.

## Architecture

```txt
React Frontend (Vite)
  - Dashboard
  - Study timer
  - Auth and guest mode

If VITE_C3_API_URL is set:
  Browser -> self-hosted API -> private PostgreSQL

If VITE_C3_API_URL is empty:
  Browser -> localStorage guest mode
```

## Security

Security posture is documented in [`SECURITY.md`](SECURITY.md) and in the [site policy](public/security.html). The current model is intentionally small: guest data stays in browser storage, signed-in account data is scoped by the backend API, email/password accounts can opt in to authenticator MFA, and task notes, simulation-event labels, or assessment-drill metadata should not be used for secrets, client data, payment details, or incident evidence. Assessment outcome reporting is descriptive training evidence, not a certification or hiring prediction.

Production headers are defined for Netlify in `netlify.toml`, for the standard Docker image in `nginx.conf`, and for the current Coolify static container in `deploy/nginx.coolify.conf`:

- `X-Frame-Options: DENY`
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`
- `Content-Security-Policy` limited to the app, Google Fonts, and `https://c3-api.mdpstudio.com.au`
- `Cache-Control: public, no-cache, no-transform` for HTML to prevent edge script injection

CI uses Node.js 22 for lint, unit tests, a real Postgres migration/integration
test, the production build, Playwright/axe checks and the production dependency
audit. The password reset test uses a loopback SMTP server to check rejected
recipients and the delivered link without sending external mail.

For coverage, `test-exclude` 8 still requires affected releases of `glob` and
`minimatch`. The npm overrides apply only to that tool. Remove them once its
dependency ranges allow the fixes and both `npm run test:coverage` and
`npm audit` pass without overrides.

CSP violation reports expire from the active database after 30 days and may
remain only in the documented backup window.

Security reports: email `meidie@mdpstudio.com.au` with the subject `Security report: Cyber Command Center`. See `SECURITY.md` for scope, data lifecycle, known gaps, and incident reporting details.

[Privacy Policy](public/privacy.html) | [Terms of Service](public/terms.html) | [Security Policy](SECURITY.md)
