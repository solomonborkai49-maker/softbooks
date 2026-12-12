# SoftBooks PostgreSQL backend

SoftBooks cloud login, accounting records, account profiles, login branding, and realtime events now use the PostgreSQL backend in `server.cjs`. The browser calls same-origin JSON endpoints; database credentials, password hashes, sessions, SMTP credentials, and Google OAuth secrets stay on the server. PostgreSQL `LISTEN/NOTIFY` publishes record and brand changes to open browsers through Server-Sent Events.

## Run locally

1. Install Node.js 20 or newer and PostgreSQL 14 or newer. Create an empty database and a database role with permission to create tables, indexes, and triggers in that database.
2. Copy `.env.example` to `.env`. Set `DATABASE_URL`, `SUPERADMIN_EMAIL`, and `SUPERADMIN_PASSWORD`. The initial password must be unique and at least 12 characters. Server startup applies `postgres-schema.sql` and creates or promotes that Super Admin account.
3. Configure SMTP (`SMTP_HOST`, port, username, password, and sender) for account confirmation and password recovery.
4. Install the server packages with `npm install`, then run `npm start` or `node serve.cjs`. Open `http://127.0.0.1:4173`.
5. Add Google OAuth credentials in Google Cloud. Set the authorized callback URI to `https://your-deployed-host/auth/google/callback`, and set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GOOGLE_REDIRECT_URI` in the server environment. Google login will show an explicit error until configured.
6. Deploy behind HTTPS. In production set `NODE_ENV=production`, use TLS for PostgreSQL (`PGSSLMODE=require`), and store `.env` in the deployment secret manager. Do not commit it.

`GET /health` reports whether the PostgreSQL connection is available. The backend listens on `PORT` (4173 by default) and serves the static app and API on the same origin, so cookie login and Google OAuth redirects work in current browsers on Windows, macOS, Linux, Ubuntu, and Kali Linux. Deployment must provide network access to the host and PostgreSQL; Google OAuth requires internet access.

## Login and account security

Email/password signup uses scrypt password hashing and requires email confirmation through SMTP. Password recovery links expire after 30 minutes. Sessions are random, stored as hashes in PostgreSQL, held in HttpOnly SameSite cookies, and expire after seven days. Login and signup attempts are rate-limited per source address. Google OAuth uses server-side client secrets, state validation, verified email, and a server-held session. Admins can be created by a signed-in Super Admin from User management; their email is their username and their initial password is set in the form. Roles are checked by the server on each request.

Use a trusted HTTPS reverse proxy in production, restrict PostgreSQL network access, back up the database, rotate credentials, and configure SMTP delivery. The sample server does not implement multi-factor authentication or organization membership sharing. Each account's accounting records remain private to that account. The local demo at `index.html#demo` remains an explicitly separate browser-storage demonstration; it is not a production login.

## Live updates and branding

Record, profile, and login-branding changes publish through PostgreSQL notifications and Server-Sent Events. Login branding is publicly readable and can only be changed by the Super Admin in Company settings. Upload the company logo, then pick the two gradient colors; saved changes update open login pages. Google profile photos appear in the account profile when available, with the company logo used as the workspace profile mark.

## Scope

This replaces the project's Supabase client/database integration and removes its browser config and schema files. It does not delete data or settings in an external Supabase project. No external database credentials were present in this checkout, so there was no remote database available to migrate or delete. If an external project contains records, export and import them into PostgreSQL before retiring that project.

SoftBooks remains a management accounting application: invoices and bills are single-amount records; it tracks partial payments, balances, aging summaries, contacts, accounts, and journal summaries. It does not provide payment processing, bank feeds/reconciliation, tax filing, line-item invoice tax, a complete double-entry ledger, or shared company workspaces.