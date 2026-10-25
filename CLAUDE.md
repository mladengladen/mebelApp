# Working rules for this repo (read first, every session)

The backend (all phases) was built by a collaborator. **My job is strictly the frontend.**
The goal is a luxurious, editorial furniture-store look, not a generic template.

Frontend notes from the project scope, the current gaps, the design direction, and the
log of backend change requests live in [frontend/FRONTEND_NOTES.md](frontend/FRONTEND_NOTES.md).

## Hard rule: do not touch the backend

Never create, edit, move, or delete anything in these paths, even for a "tiny fix":

- `src/` (all .NET projects: Domain, Application, Infrastructure, Api, controllers, services,
  repositories, DTOs, validators, middleware, migrations, seeders, email templates, `.resx`)
- `tests/` (.NET tests)
- `mebel_schema.sql`, `Seed/`, `Mebel.slnx`
- Database: no migrations, no SQL, no `dotnet ef` commands that change the schema or data
- `appsettings*.json` and any backend config
- `frontend/src/lib/api/generated/` (generated from the API's OpenAPI, never hand-edited)

Ask the user first before touching:

- `.github/workflows/` (CI), root `README.md`, `.gitignore`
- `frontend/vite.config.ts` proxy entries and the keys in `frontend/.env.example`

**If a frontend change needs anything from the backend** (a new endpoint, a new field in a
response, a different error code, a new setting, a CORS/CSP change, a new image size):
stop, do NOT change it, tell the user exactly what is needed and why, and add it to the
"Backend change requests" list in `frontend/FRONTEND_NOTES.md` so it can go to the collaborator.

## Frontend code that is bound to the server contract (behavior-preserving changes only)

These files are frontend, but they implement rules the server depends on. Restyle and
restructure the UI around them freely, but do not change what they send or how they behave:

- `frontend/src/lib/api/client.ts` and every `features/**/api/*.ts`: endpoints, HTTP methods,
  request/response shapes, the `X-Requested-With: mebel-web` CSRF header, `Accept-Language`,
  `credentials: 'include'`
- `frontend/src/lib/auth/AuthContext.tsx`: access token in memory only (never localStorage),
  one refresh request at a time
- `frontend/src/lib/cart/CartContext.tsx`: cart stores only `variantId` + `quantity`
- Checkout: the `Idempotency-Key` lifecycle, the removed-items popup flow, the Terms checkbox
- Prices: render only what the API returns through `Price` and `formatMKD`. No price,
  discount, total, or stock math in React. Stock labels come from the server's `stockState`.

## Frontend standards to keep (from the scope)

- Mobile-first; no horizontal scroll at 320px; check 320 / 390 / 768 / 1024 / 1440.
- Design tokens only (`frontend/src/styles/`), no hardcoded colors/spacing in feature code
  (color swatch `HexCode` values are the exception).
- WCAG 2.2 AA: 4.5:1 text contrast, visible focus, keyboard-operable drawers/modals/carousel
  (focus trap, Esc, focus returns), labels on inputs, `prefers-reduced-motion` respected.
- Fonts must support Cyrillic (Macedonian) and Latin. Inputs at least 16px. Touch targets 44px.
- All UI text in `frontend/src/locales/{en,mk}/*.json`; every key exists in both languages.
- Reuse `src/components/ui` in shop and admin; one component per file; pages stay thin.
- Before calling work done: `cd frontend && npm run lint && npm run typecheck && npm run build`.
  Preview without the API: `npm run dev:mock`.
- Keep the Playwright selectors in `frontend/e2e/` working, or update those tests with the change.
