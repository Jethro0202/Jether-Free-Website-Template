# Jether Studio Authentication Starter

This repository is a collection of **static HTML templates**. The optional authentication starter adds a small Node.js/Express service; it does not magically make every independent template private. Deploy the server and route any page that must be private through server-side authorization before using it for real customer data.

## Included

- Email/password registration (disabled by default; opt in with `ALLOW_PUBLIC_REGISTRATION=true`).
- Login and logout with server-side sessions stored in SQLite.
- Password hashes using bcrypt (12 rounds); passwords are never stored in plaintext.
- Session ID regeneration on login/registration to reduce session fixation risk.
- HttpOnly, SameSite=Lax cookies; Secure cookies in production.
- CSRF token required on state-changing authentication endpoints.
- Rate limits for login, registration, and password reset.
- Single-use, 30-minute password reset tokens stored as SHA-256 hashes.
- Generic forgot-password response to reduce account enumeration.
- Admin account creation from the local command line; admin-only user-list endpoint.
- Security headers via Helmet and JSON request-size limits.

## Requirements and setup

Use Node.js 20 or newer.

```bash
npm install
cp .env.example .env
```

On Windows PowerShell, use:

```powershell
Copy-Item .env.example .env
```

Edit `.env`. Set `SESSION_SECRET` to a unique random value of at least 32 characters. For example, generate one with:

```powershell
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
```

Then create the first administrator (use a unique password of at least 12 characters):

```bash
npm run create-admin -- "Site Administrator" admin@example.com "Replace-This-With-A-Long-Password"
```

Start the server:

```bash
npm start
```

Open `http://localhost:3000/` for the template gallery. Preview any website from its card. Open `http://localhost:3000/auth/login.html` for sign-in. The protected sample account page is `/account` (sign in first).

## Public registration

Public registration is **off by default**. To allow self-service sign-up, set:

```env
ALLOW_PUBLIC_REGISTRATION=true
```

Restart the server after changing environment variables. For a client portal, keep this off and provision users through a trusted admin workflow rather than exposing unrestricted registration.

## Password reset email

Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, and `APP_BASE_URL` in `.env`. In development only, if SMTP is not configured, the reset URL is printed to the server console. In production, password reset fails safely if SMTP is not configured; it will not expose reset tokens in HTTP responses.

## API

All endpoints are same-origin and use cookie sessions.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/auth/csrf` | Create/read CSRF token |
| GET | `/api/auth/me` | Current session user + CSRF token |
| POST | `/api/auth/register` | Create user (requires registration enabled) |
| POST | `/api/auth/login` | Verify credentials and create session |
| POST | `/api/auth/logout` | Destroy session |
| POST | `/api/auth/forgot-password` | Request reset email |
| POST | `/api/auth/reset-password` | Consume reset token and change password |
| GET | `/api/auth/admin/users` | Admin-only user listing |
| GET | `/account` | Example protected page |

For POST requests, send the CSRF token in `X-CSRF-Token`. Do not store session IDs or authentication tokens in localStorage or embed credentials in frontend code.

## Important production checklist

- Use HTTPS and set `NODE_ENV=production`.
- Set a strong, unique `SESSION_SECRET`; never commit `.env`.
- Configure a real SMTP provider and verify domain authentication (SPF/DKIM/DMARC).
- Keep public registration disabled unless the product needs it.
- Back up and restrict access to the SQLite `data/` directory.
- Use a persistent disk; ephemeral hosting filesystems will lose users/sessions.
- For multiple server instances, replace SQLite session storage with a shared production session store and use a managed database.
- Add email verification, account lockout/monitoring, audit logs, MFA, and admin user-management workflows before handling sensitive or regulated data.
- The included `/account` page is an example. Protect every private page and API route on the server; hiding links or adding frontend redirects is not access control.

## Template behavior and customization

- The gallery at `/` is generated from each template's `template.json` metadata.
- Preview a template at `/templates/<folder>/`, for example `/templates/agency/`.
- The template websites are public static pages. The login system does not automatically protect their HTML, images, forms, or APIs.
- To make a client dashboard or private page, create an Express route and apply `requireAuth` on the server before sending the page or returning private data. Do not rely on JavaScript redirects or hidden navigation links for authorization.
- Edit each template inside `templates/<folder>/`. Its `README.md` describes its pages and customization notes. Keep its included license and attribution notices.

This starter is an implementation baseline, not a security certification or a substitute for a production security review. The static templates are ready to preview and customize; the authentication starter must be tested in your own deployment environment and should receive a security review before handling real customer accounts or sensitive information.
