# Mebel

B2C furniture web shop (ASP.NET Core 10 + React/Vite). Phase 1 delivers the **foundation** only: onion solution, EF schema/migrations/seed, Hangfire/health/OpenAPI wiring, Tailwind design shell, docker-compose, and CI.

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
- Docker (SQL Server via `docker-compose`)

## Quick start (local)

1. **Copy secrets (never commit real values)**

   ```bash
   cp .env.example .env
   cp src/Mebel.Api/appsettings.Development.Example.json src/Mebel.Api/appsettings.Development.json
   cp frontend/.env.example frontend/.env.development
   ```

   Edit `appsettings.Development.json`: set `ConnectionStrings:DefaultConnection`, `Jwt:SigningKey`, and `Seed:AdminPassword`.

2. **Start SQL Server**

   ```bash
   docker compose up -d
   ```

3. **Run the API** (applies EF migrations + seed on Development startup)

   ```bash
   dotnet run --project src/Mebel.Api --launch-profile http
   ```

   - Health: `GET http://localhost:5080/health`
   - OpenAPI: `http://localhost:5080/openapi/v1.json`
   - Hangfire dashboard: `http://localhost:5080/hangfire` (Admin cookie session; see below)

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
| `ConnectionStrings:DefaultConnection` | SQL Server |
| `Jwt` | Access/refresh token settings |
| `Smtp` | MailKit email |
| `Translator` | Azure Translator (off by default; stub in Phase 1) |
| `App` | Frontend URL, CORS, `Europe/Skopje`, trusted proxies |
| `Images` | WebP sizes + **banner 1600×900** (validation in Catalog) |
| `Hangfire` | Dashboard on/off + cookie lifetime |
| `Seed` | Admin email/password (secret) |
| `Settings` table | Runtime business settings (seeded; admin-editable later) |

## Hangfire admin access

1. Authenticate as Admin (Auth phase).
2. `POST /api/admin/hangfire-session` with CSRF header `X-Requested-With: mebel-web`.
3. Open `/hangfire` in the same browser (HttpOnly cookie scoped to `/hangfire`).

## Launch checklist stubs

### Email deliverability (before production)

- [ ] SPF record for the sending domain
- [ ] DKIM signing configured on the SMTP provider
- [ ] DMARC policy published
- [ ] SMTP `From` address uses that domain (`Smtp:FromAddress`)

### Security headers

- [ ] Confirm `SecurityHeaders` CSP / HSTS in API responses
- [ ] Mirror CSP on the reverse proxy that serves the SPA

## Tests

```bash
dotnet test Mebel.slnx
cd frontend && npm run lint && npm run typecheck && npm run build
```

Architecture tests enforce onion dependency rules (Domain inward-only; controllers must not reference Infrastructure/EF).

## Phase 1 scope / out of scope

**In:** schema + EF + seed, DI/options, Serilog + correlation id, `/health`, Hangfire + email queue stub, audit interceptor, security headers, OpenAPI + `api:generate` script, frontend tokens/Manrope/app shell/base UI/i18n/proxy, docker-compose, CI skeleton, README.

**Out:** Auth, Catalog, Checkout, Admin feature work, Playwright scenarios, real Azure Translator, mock payment page.
