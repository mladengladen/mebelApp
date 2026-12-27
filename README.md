# Mebel

Furniture web shop for the Macedonian market: catalogue with filters and variants, cart and checkout, customer accounts, returns and an admin panel. In Macedonian and English.

![Home page](docs/screenshots/home.jpg)

| Catalogue | Product |
| --- | --- |
| ![Catalogue](docs/screenshots/catalog.jpg) | ![Product page](docs/screenshots/product.jpg) |

<img src="docs/screenshots/mobile.jpg" alt="Home page on a phone" width="300">

**Built with** React, Vite, TypeScript, Tailwind 4 · ASP.NET Core 10, EF Core, SQL Server · Hangfire

## Try the storefront without a database

```bash
cd frontend
npm ci
VITE_USE_MOCK=true VITE_DEFAULT_LANGUAGE=mk VITE_SUPPORTED_LANGUAGES=en,mk npm run dev
```

Sample products and illustrations are placeholders. Sign-in and checkout need the API.

---

## Development

B2C furniture web shop (ASP.NET Core 10 + React/Vite). Current line includes **Phase 1–3**: foundation, Auth, and **Catalog** (`PricingService`, categories/articles/filters/details, WebP images, home + catalog UI, JSON-LD).

This project does **not** use Docker. Point the API at your own SQL Server with a connection string.

## Solution layout

```
src/
  Mebel.Domain/          entities, enums, rules
  Mebel.Application/     options, interfaces, feature stubs
  Mebel.Infrastructure/  EF Core, Hangfire, email, seed, adapters
  Mebel.Api/             MVC controllers, middleware, composition root
tests/
  Mebel.Application.Tests/
  Mebel.Api.Tests/
  Mebel.ArchitectureTests/
frontend/                Vite + React + TS + Tailwind 4
Seed/settlements.csv
mebel_schema.sql         source-of-truth SQL (includes Phase 1 additions)
```

## Prerequisites

- .NET 10 SDK
- Node.js 22+
- An existing SQL Server instance you can reach (local or remote)

## Quick start (local)

1. **Copy secrets (never commit real values)**

   ```bash
   cp src/Mebel.Api/appsettings.Development.Example.json src/Mebel.Api/appsettings.Development.json
   cp frontend/.env.example frontend/.env.development
   ```

   Or use [user-secrets](https://learn.microsoft.com/en-us/aspnet/core/security/app-secrets) instead of a Development JSON file:

   ```bash
   cd src/Mebel.Api
   dotnet user-secrets init
   dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Server=YOUR_SQL_HOST;Database=Mebel;User Id=YOUR_USER;Password=YOUR_PASSWORD;TrustServerCertificate=True;Encrypt=False"
   dotnet user-secrets set "Jwt:SigningKey" "CHANGE_ME_to_a_long_random_signing_key_at_least_32_chars"
   dotnet user-secrets set "Seed:AdminPassword" "ChangeMe!Admin1"
   ```

2. **Configure SQL Server**

   Edit `appsettings.Development.json` (or user-secrets) and set:

   - `ConnectionStrings:DefaultConnection` — your SQL Server
   - `Jwt:SigningKey` — long random secret (≥ 32 chars)
   - `Seed:AdminPassword` — initial admin password

   Create an empty database named `Mebel` (or whatever you put in the connection string) if your login cannot create databases. EF will apply migrations and seed on Development startup.

3. **Run the API** (applies EF migrations + seed on Development startup)

   ```bash
   dotnet run --project src/Mebel.Api --launch-profile http
   ```

   - Health: `GET http://localhost:5080/health`
   - OpenAPI: `http://localhost:5080/openapi/v1.json`
   - Hangfire dashboard: `http://localhost:5080/hangfire` (Admin cookie session; see below)

   To migrate/seed without leaving the process running:

   ```bash
   dotnet ef database update --project src/Mebel.Infrastructure --startup-project src/Mebel.Api
   ```

   Seed still runs when the API starts in Development (or with `--migrate`).

4. **Run the frontend**

   ```bash
   cd frontend && npm install && npm run dev
   ```

   Vite proxies `/api`, `/health`, `/hangfire`, and `/openapi` to `http://localhost:5080`.

5. **Generate TS client** (API must be running)

   ```bash
   cd frontend && npm run api:generate
   ```

## Config keys

See `src/Mebel.Api/appsettings.Example.json` and `frontend/.env.example`.

Notable options:

| Section | Purpose |
|---|---|
| `ConnectionStrings:DefaultConnection` | Your SQL Server |
| `Jwt` | Access/refresh token settings |
| `Smtp` | MailKit email |
| `Translator` | Azure Translator (off by default; stub in Phase 1) |
| `App` | Frontend URL, CORS, `Europe/Skopje`, trusted proxies |
| `Images` | WebP sizes + **banner 1600×900** (validation in Catalog) |
| `Hangfire` | Dashboard on/off + cookie lifetime |
| `Seed` | Admin email/password (secret) |
| `Settings` table | Runtime business settings (seeded; admin-editable later) |

## Auth (Phase 2)

- Access JWT is returned in JSON and kept **in memory** in the SPA (never `localStorage`).
- Refresh token is an HttpOnly `SameSite=Lax` cookie `mebel_refresh` (path `/api/auth`), hashed in `UserTokens`, rotated on every refresh.
- Every non-GET `/api` call must send `X-Requested-With: mebel-web` (added by the frontend `apiFetch` helper).
- Seeded Admin: `Seed:AdminEmail` / `Seed:AdminPassword` (email already verified).

Useful endpoints: `POST /api/auth/register|login|refresh|logout|verify-email|resend-verification|forgot-password|reset-password`, optional `GET /api/auth/verify-email?token=` (API host only), `GET/PUT /api/profile`, `GET/POST/PUT/DELETE /api/addresses`, `GET /api/settlements`.

**Email verification links** use the SPA: `{App:FrontendBaseUrl}/verify-email?token=…` (default `http://localhost:5173`). The page then `POST`s `/api/auth/verify-email` via fetch (Vite XHR proxy). Do **not** put `http://localhost:5173/api/auth/verify-email` in emails — full-page Vite `/api` navigation often returns `ERR_EMPTY_RESPONSE` and never hits Kestrel.

Local smoke: register → **resend** if needed → open the new verification link → confirm API logs `POST /api/auth/verify-email` → success UI → login → Profile → add address. Or log in as Admin with the seed password.

## Hangfire admin access

1. Authenticate as Admin (JWT in memory + refresh cookie).
2. `POST /api/admin/hangfire-session` with CSRF header `X-Requested-With: mebel-web`.
3. Open `/hangfire` in the same browser (HttpOnly cookie scoped to `/hangfire`).

## Launch checklist (Release readiness)

### Email deliverability (before production)

- [ ] SPF record for the sending domain (TXT include for your SMTP provider)
- [ ] DKIM signing configured on the SMTP provider; public DKIM DNS record published
- [ ] DMARC policy published (`v=DMARC1; p=…`) and monitored
- [ ] SMTP `From` address uses that same domain (`Smtp:FromAddress` / `Smtp:FromName`)
- [ ] Send a test verification + order email and confirm inbox (not spam) from a consumer mailbox

### Security headers

- [ ] Confirm API responses include `SecurityHeaders` middleware values (CSP, HSTS, `X-Content-Type-Options: nosniff`)
- [ ] Mirror / align CSP on the reverse proxy that serves the SPA (no inline scripts unless Turnstile is enabled)
- [ ] Confirm CSRF: non-GET `/api` without `X-Requested-With: mebel-web` is rejected
- [ ] Confirm Hangfire `/hangfire` is blocked without Admin session cookie

### SEO / crawl

- [ ] `GET /robots.txt` disallows `/admin`, `/api`, `/hangfire`, checkout/account paths and points at `/sitemap.xml`
- [ ] `GET /sitemap.xml` lists home, catalog, legal pages, active categories, and active articles
- [ ] Set production `App:FrontendBaseUrl` and `VITE_PUBLIC_SITE_URL` to the public HTTPS origin (canonical URLs)

### Playwright smoke

```bash
# API + Vite must already be running (full stack; no frontend mock mode)
cd frontend && npx playwright test
```

Covers home load, catalog navigation, login page, legal page, cart drawer, and a mobile no-overflow check.

## Tests

```bash
dotnet test Mebel.slnx
cd frontend && npm run lint && npm run typecheck && npm run build
cd frontend && npm run test:e2e   # expects API + Vite on :5173
```

CI runs unit, architecture, format, and frontend lint/tsc/build. It does **not** start a database. Integration tests that need SQL Server skip unless `ConnectionStrings__DefaultConnection` (or the equivalent config) is set.

Architecture tests enforce onion dependency rules (Domain inward-only; controllers must not reference Infrastructure/EF).

## Phase scope

Phases 1–11 delivered on stacked PRs (foundation → auth → catalog → cart/checkout → orders → admin settings → admin orders → catalog CRUD → returns → analytics → users/cleanup).

**Phase 12 (this branch):** `sitemap.xml` / `robots.txt`, canonical URLs via `Seo`, Playwright smoke expansion, README launch checklist (SPF/DKIM/DMARC + security headers).

**Later (Phase 13):** delivery fee per settlement; clearer customer-facing status wording. No Docker.
