# Frontend notes (Mebel)

Working notes for the frontend redesign. Source: `project-scope (5).txt` (the full scope) plus a
read of the current code on 2026-10-22. Rules about what not to touch are in the root `CLAUDE.md`.

## Stack and where things live

- React 19 + TypeScript + Vite 8, React Router 7, react-i18next (`en` default, `mk`), Tailwind 4
  on top of CSS-variable tokens, `class-variance-authority` + `clsx` for component variants.
- Tokens: `src/styles/tokens.css` (mapped into Tailwind in `src/styles/index.css` `@theme`).
- Fonts: Manrope (Latin + Cyrillic woff2, self-hosted) in `src/styles/fonts.css`.
- Design system: `src/components/ui` (Button, Input, Modal, Badge, Spinner, EmptyState, PhoneInput).
- Shell: `src/components/layout` (AppShell, Header, Footer, CartDrawer), consent banner, `Price`, `Seo`.
- Features: `src/features/shop/*` and `src/features/admin/*` (pages + thin `api/` modules).
- Routes: `src/routes/AppRoutes.tsx` (one tree; admin routes behind `RequireAuth roles={['Admin']}`).
- Mock mode (no API/SQL needed): `npm run dev:mock` (data in `src/lib/api/mockCatalog.ts`).
- Checks: `npm run lint`, `npm run typecheck`, `npm run build`, `npm run test:e2e`.

## Pages that exist (routes)

Shop: `/` home, `/articles` catalog, `/articles/:slug` details, `/checkout` (gate, address and
delivery, payment), `/checkout/confirmation`, `/payments/mock`, `/orders` (My Orders, signed-in only),
`/orders/:id`, `/orders/track/:token`, `/login`, `/register`, `/verify-email`, `/forgot-password`,
`/reset-password`, `/resend-verification`, `/profile`, `/legal/:page` (privacy, cookies, terms, returns).

Admin: `/admin` dashboard, `/admin/analysis`, `/admin/users`, `/admin/settings`,
`/admin/settlements`, `/admin/orders` (+ `:id`), `/admin/colors`, `/admin/sizes`, `/admin/angles`,
`/admin/categories`, `/admin/articles` (+ `:id`), `/admin/promotions` (+ `:id`), `/admin/returns`
(+ `:id`), plus the Jobs link (Hangfire, opens a new tab).

## Frontend requirements from the scope (the checklist)

### Look and feel
- Clean, calm, image-led. Warm neutral palette: off-white background, charcoal text, ONE restrained
  accent for primary actions. Generous whitespace, large photos with a consistent aspect ratio,
  subtle shadows and corners. The product photo is the hero; screens are never crowded.
- All colors, spacing, radius, shadows, type scale, breakpoints, z-index as tokens in `src/styles/`.
  Shop and admin share tokens and `components/ui`; admin may be denser.
- One or two fonts with full Cyrillic + Latin, `font-display: swap`, body at least 16px with
  line height about 1.5, tabular figures for prices.
- One primary action per screen, consistent button hierarchy.
- Breakpoints: 360 base, 640, 768, 1024, 1280. Check 320, 390, 768, 1024, 1440.

### Layout patterns
- Header: menu button on mobile; cart icon with count badge and language picker always visible.
  Items: Articles, My Orders, Profile/Logout or Login/Register, language (en/mk), cart (opens drawer).
- Home: hero (headline, subtext, CTA to categories page; text from i18n, image from frontend
  assets, not admin-editable), banner carousel (promotions marked "show as banner"), categories,
  all articles, search.
- Product grid: 2 columns on phones, 3 on tablets, 4 on desktop, same image ratio on every card.
- Cards: name, image, price (final, original struck through), discount badge (`-20%` for percent,
  a sale icon for amount-off/fixed price), stock label ("Only N left") from server `stockState`.
- Catalog filters: full-screen panel or bottom sheet on mobile (Apply + Clear), sidebar on desktop.
  Sorting is a simple select. Price range, color, size, angle, in stock. Pagination. Subcategories.
- Article details: image first then info on mobile, two columns on desktop. Sticky Add to cart bar
  with price on mobile. Breadcrumbs. Color swatches with names; size and angle as chips; options
  that cannot be chosen are disabled. Selecting a variant updates price and stock.
- Cart drawer: full width on mobile, side panel on desktop, total + Order button always visible.
  Cart changes announced with `aria-live`. Trust info near cart and checkout (delivery, returns,
  payment methods, contact).
- Checkout: one column on mobile with a collapsible order summary, two columns on desktop. Gate page
  (login on the right, Continue as guest on the left) stacks on mobile.
- Modals (cart-removed items, promotion conflict, confirms, return request, cookie preferences):
  full screen or bottom sheet on mobile, scrollable, focus trap, Esc closes, focus returns.
- Tables (My Orders, admin lists): stacked cards on mobile, or scroll inside their own container.
- Admin: fully usable on tablets; dashboard, orders list/details, status changes usable on phones.
- Cookie banner: compact on mobile. Accept all / Reject non-essential / Manage preferences.
- Banner carousel: swipe on touch, arrows and dots on desktop, pauses on hover/focus, no
  auto-advance with reduced motion, fixed aspect ratio (banner images are 1600x900 per README).
- States: clear empty states, skeletons that match the layout, clear success/error feedback.

### Accessibility (WCAG 2.2 AA)
- 4.5:1 text contrast, 3:1 UI elements, visible focus style.
- Keyboard for everything (drawers, modals, carousel, variant picker).
- Landmarks, a label for every input, errors linked with `aria-describedby`, alt = article name.
- Never color alone: swatches have names, stock state has text. Respect `prefers-reduced-motion`.
- Touch targets at least 44x44, inputs at least 16px, correct `type`/`inputmode`/`autocomplete`.

### Images and performance
- API returns three WebP URLs per image: `thumbnail` (cart drawer, admin lists), `card` (cards,
  listings), `full` (article details). Use `srcset`/`sizes`, explicit size or `aspect-ratio`,
  `loading="lazy"` below the fold, eager for hero and first row.
- Targets: LCP <= 2.5s, CLS <= 0.1, INP <= 200ms. Route-based code splitting: the admin must
  never be in the shop bundle.

### Code organization
- Feature folders with `api/`, `components/`, `hooks/`, `pages/`, `types/`, `schemas/`, `utils/`.
- Components never call `fetch` directly; one hook per query/mutation; pages are thin; split files
  over about 200 lines; presentational components separate from data-fetching ones.
- Reusable UI to have: Button, Input, Select, Modal, ConfirmDialog, Pagination, Badge, Price,
  DataTable, FormField, EmptyState, Spinner (plus Skeleton, Drawer/Sheet, Checkbox as needed).
  One confirm popup reused for cart-removed, promotion-conflict, and block-user dialogs.
- i18n split per feature namespace, keys grouped by screen, every key in both languages.
- Route paths, query param names, localStorage keys, cookie names in constants files.

### SEO (frontend side)
- Per-page localized `<title>` and meta description (`components/seo/Seo.tsx`), canonical URL
  without filter/sort params, Product JSON-LD on details from API values only.

## What I found in the current UI (gaps to fix)

Design
- Looks like a default template: one font (Manrope), small headings, boxed bordered cards,
  `radius-lg` everywhere, a gradient wash on the body background, no real photography (hero is a
  placeholder SVG; mock products are gradient SVGs).
- Home hero uses hardcoded hex gradients in `HomePage.tsx` (breaks the tokens rule).
- No brand mark: "Mebel" is plain bold text. No logo exists yet.

Layout and components
- Header crams ~12 admin links into the shop header; the cart button is text, not an icon with a
  badge; language is a raw `<select>`. Admin has no layout of its own (no sidebar).
- Product grids are 1/2/3 columns (home) and 1/2/3 (catalog); scope wants 2/3/4.
- No `srcset`/`sizes` anywhere. No skeletons (spinners only).
- Banner carousel: fade only, auto-advances every 5s, no swipe, arrows, dots, pause, or
  reduced-motion check.
- `Modal` has Esc but no focus trap and no focus return; close button is a "×" character.
- Missing UI pieces: Select, Checkbox, FormField, ConfirmDialog, Pagination, DataTable, Skeleton,
  Drawer/Sheet, Breadcrumbs, icon set.
- Home search does a full page reload (`window.location.href`) instead of router navigation.

Architecture (frontend-only, can be fixed without the backend)
- No route-based code splitting: every admin page is statically imported, so the admin ships in
  the shop bundle.
- Pages call `apiFetch` directly (13 shop pages); no query hooks / React Query yet.
- `src/lib/api/generated/` is empty (only a README): types are hand-written. Generating them
  needs the API running (`npm run api:generate`); that is a frontend task, not a backend change.
- Several files are over the ~200 line guideline (CheckoutPage 508, AdminUsersPage 435,
  AdminArticleEditPage 379, ProfilePage 362, CatalogPage 360, AdminPromotionEditPage 358).

Keep working (e2e selectors in `e2e/smoke.spec.ts`)
- A link named "Mebel" in the banner, a nav with `aria-label="Main"` containing the Articles link,
  a button named cart/кошница that opens a `role="dialog"`, an `h1` on login and legal pages.

## Design direction: "quiet luxury", editorial (approved 2026-10-22)

The user approved going ahead on 2026-10-22. There is no client brand yet (this is a demo), so the
name stays "Mebel" with a typographic wordmark (`components/layout/Wordmark.tsx`) and an arch
favicon. Both are easy to swap when the client picks a name and logo.

- Mood: a high-end furniture house catalog (think Minotti, Poltrona Frau, Ligne Roset). Calm,
  confident, a lot of air. Photography does the selling; the UI steps back.
- Type: a refined high-contrast serif for display (Cormorant Garamond, full Cyrillic, self-hosted)
  for headlines, product names, and prices at large sizes; Manrope (already in the repo) for UI
  text, labels, and body. Small uppercase labels with wide letter spacing for section eyebrows.
- Color: warm ivory background, linen/stone surfaces, deep espresso-ink text, warm stone for
  secondary text, and a single accent (deep cognac/bronze) used sparingly for primary actions and
  details. Hairline borders instead of boxes. No gradients, no glassy blur everywhere.
- Shape and depth: near-square corners (2-4px), almost no shadows; depth from images and spacing.
- Layout: full-bleed hero photo with a large serif headline; asymmetric editorial sections
  (big image + text block), wide gutters, a generous vertical rhythm; product cards without
  borders (image on linen, name in serif, price below, small uppercase tag for sale/stock).
- Header: centered wordmark (spaced uppercase "MEBEL"), nav on the left, icons on the right
  (search, account, language, bag with count). Transparent over the hero, solid on scroll.
  A thin announcement bar for delivery/returns trust info.
- Motion: slow, soft fades and image reveals; nothing bouncy; off with reduced motion.
- Admin: same tokens, quieter and denser, with its own sidebar layout.
- Photography: the single biggest factor. Needs real interior/product photos (licensed for
  commercial use) for the hero, editorial sections, and mock products.

## Redesign progress

Done (2026-10-22):
- Foundation: new tokens (`styles/tokens.css`), Cormorant Garamond display serif (self-hosted,
  Latin + Cyrillic, OFL) next to Manrope, base styles and utilities (`container-page`, `eyebrow`,
  `display-heading`, `link-underline`, animations) in `styles/index.css`.
- UI kit: Button variants + ButtonLink, Input, Badge tones, Modal (focus trap, Esc, focus return,
  scroll lock via `hooks/useDialog.ts`, bottom sheet on phones), Skeleton, Spinner, EmptyState,
  Icon set, SectionHeading.
- Shell: announcement bar (from public settings), new header (centered wordmark, transparent over
  the home hero, icon cart with count, EN/MK switch, fits at 320px), full-screen mobile menu,
  dark footer with contact and seller details, skip link, restyled cart drawer and cookie banner.
- Admin: own sidebar layout (`features/admin/components/AdminLayout.tsx`), admin links removed from
  the shop header, every admin page lazy-loaded (not in the shop bundle any more).
- Home: hero photo, intro + search (router navigation, no full reload), category index, new
  arrivals grid (2/3/4 columns, 4:5 images with srcset), offers carousel (swipe, arrows, dots,
  pause, reduced motion), editorial band, services strip.
- Fixed two pre-existing type errors in `AdminPromotionEditPage.tsx` (build was failing).
- Checked: no horizontal scroll at 320px on home, catalog, details, login, register, orders, legal,
  checkout; e2e smoke selectors still match.

Done (2026-10-22, second pass):
- New UI pieces: Breadcrumbs, Select, Checkbox, OptionChip (swatch + name), Pagination, Drawer
  (bottom sheet on phones, left panel from 640px), Disclosure (native details/summary).
- Shared shop pieces: `features/shop/types/catalog.ts` (response shapes), ArticleGrid (2/3/4 columns
  with skeletons, used by home, catalog, related), StockLabel, TrustList.
- Catalog: category tabs (+ subcategory row), filter sidebar on desktop and filter sheet below
  1024px (same draft form, Apply / Clear pinned), active-filter chips that remove one filter,
  toolbar with result count and sort, numbered pagination, empty state with Clear. Same URL
  params and API query as before; logic split into `catalog/hooks/*`.
- Article details: pinned photo on desktop, edge-to-edge on phones, category eyebrow, price with
  discount badge, stock label with text, variant chips (unavailable ones disabled), add-to-cart
  confirmation with "View cart" (opens the drawer via `OPEN_CART_EVENT`), trust list, Details
  and Delivery & returns sections, "More from <category>", and a sticky add-to-cart bar below
  1024px that appears once the main button scrolls away. Variant matching logic and the cart
  payload are unchanged (moved to `article/hooks/useVariantSelection.ts` / `useAddToCart.ts`).
- Shell: every route change scrolls to the top (query-only changes do not).
- Checked: no horizontal scroll at 320px on catalog (with filters) and details; filters, chips,
  add to cart verified in the mock preview.

Done (2026-10-22, third pass):
- New UI pieces: FormField (label, hint, error, aria-describedby), PasswordInput (show/hide),
  RadioCard, Alert; PhoneInput shows only the dial code when closed; Checkbox wraps long labels.
- Account pages: shared `auth/components/AuthLayout` (form + editorial photo on desktop);
  login form extracted to `auth/components/LoginForm` (same logic as before) and reused on the
  checkout gate; register, forgot, reset, resend, verify restyled with the same requests.
  Verify-email failure now offers "Resend verification" instead of "Back to login".
- Checkout: gate page with guest card (left) and a real login form (right), as the scope asks;
  numbered sections (delivery, contact, address, payment), radio cards, server-priced summary
  with lines, free delivery, VAT line only when the rate is above 0, minimum-order notice;
  collapsible summary on phones, sticky summary on desktop. State, effects and the submit
  function are unchanged apart from the bug fix below.
- Bug fix (frontend, pre-existing): after a COD order the shopper was sent to the home page
  instead of the confirmation page. `clear()` re-rendered checkout with an empty cart before
  React Router (which applies navigation as a transition) showed the confirmation, so the
  empty-cart `<Navigate to="/">` won. An `orderPlaced` flag now skips that redirect.
- Confirmation and mock payment pages restyled (same logic).
- Mock mode now also answers settlements, cart price/validate, place order and mock pay/fail
  (`src/lib/api/mockCheckout.ts`), so the full guest checkout can be demoed without the API.
- Checked in the mock preview: COD order to confirmation, card order to payment page to
  confirmation, cart kept until payment succeeds, no horizontal scroll at 320px on all of these.

Done (2026-10-22, fourth pass):
- New UI pieces: StatusPill, Textarea, Toast (fixed bottom, aria-live), a `danger` button variant.
- Orders: My Orders list rows (number, date, status pill, item count, total, cancel deadline),
  return requests as cards with the shop's note, guest panel pointing to login/register;
  order detail with progress bar (received, being prepared, completed; canceled note), items and
  stored totals (discount, free delivery, VAT only when the stored rate is above 0), history
  timeline, and a sidebar for delivery, contact, payment and cancel. Tracking reuses the same
  view. Return request popup uses the new form fields. Effects, cancel handlers and the return
  submit are unchanged (checked by diff).
- Profile: greeting header, section navigation (sticky on desktop, scrollable tabs on phones),
  personal info, address cards with a default badge, add-address card, password with show/hide,
  bottom toast. All handlers unchanged (checked by diff); markup split into
  `profile/components/*`.
- Layout fix: single-column page grids now use `grid-cols-1` so a wide child (one-line tabs,
  long SKUs) cannot widen the page on phones (the profile page was 494px wide at 320px).
- Mock mode now has a demo customer (any email + password logs in), two sample orders, an
  address, eligible returns, profile save, cancel, and tracking links (`mockAccount.ts`,
  `mockStore.ts`; state kept in sessionStorage). Orders placed in checkout show up in My Orders.
- Checked in the mock preview: guest empty state, login, list, detail, tracking, return request,
  profile save, logged-in checkout prefill, cancel; no horizontal scroll at 320px on any of them.

Next: legal pages (and the cookie preferences modal), then the admin pages.

Demo photos (Unsplash License: free for commercial use, no attribution required), in
`public/images/`: hero `photo-1783110688414-6aea203563f2`, editorial texture
`photo-1768946131536-39b5f3ec329d`, editorial dining `photo-1771596378772-858323ca698f`, banner
`photo-1776186243368-50a3ed7cd200`, demo products (mock catalog only) corner sofa
`photo-1759722665614-265fdf133b37`, dining table `photo-1605635544350-5796fb1622d1`, chair
`photo-1598300042247-d088f8ab3a91`, lounge chair `photo-1605797063353-4cbcb6027f2c`.

## Backend change requests (for the collaborator)

When a frontend change needs something from the backend, add it here with: what is needed, which
screen needs it, and why. Do not implement it on the frontend side.

1. (Optional) Real photos for the full-stack demo. `DemoCatalogSeeder` writes generated placeholder
   images, so with the real API the product cards will not look like the mock preview. Either the
   admin uploads the photos in `public/images/demo/` through the article form, or the seeder could
   use them. No change needed if uploading through the admin is fine.
2. (Optional, only if wanted) Category images. Categories have no image field, so the home page
   shows a typographic category list. Image tiles per category would need an image on `Categories`
   and in the category DTO.

### Catalog / images / variants / shop (scope 2026-10-25)

Most of the new product work needs API + schema changes. Frontend can build UI against mocks first,
but nothing below can ship against the current contract.

3. **Article image gallery (many images).** Today `Article.ImgPath` is a single path; admin upload
   only works after save (`POST /api/admin/Articles/{id}/image`). Need: gallery of images per
   article; upload/attach on create (before or with first save); admin list/detail returns all
   images with thumbnail/card/full URLs; shop details returns the full gallery for the under-image
   slider. Fixed export size / ratio **3:2**; server validates ratio on upload.

4. **Per-variant image + default variant.** Variants have no image and no `IsDefault`. Need:
   `IsDefault` (exactly one per article); optional image per variant (upload or pick from article
   gallery); article default image/color derived from the default variant; card/list DTOs can
   resolve a color-matched (or default) image when filtering/searching by color; details main
   image follows the selected variant.

5. **Promotion banner ratio 3:1.** Current `ImageOptions` banner is 1600×900 (16:9). Need fixed
   **3:1** export size and server ratio validation. One image per promotion (already true).

6. **Remove Angles entirely.** Drop `Angles` entity/table, admin controller/API, seeder data,
   `ArticleVariant.AngleId`, uniqueness index that includes angle, filter options, details
   `availableAngles`, order-item angle snapshots, translations. Corner products become a normal
   subcategory if the admin creates one. Variant uniqueness = without angle.

7. **Remove Sizes entity; use W×H×D on the variant.** Drop `Sizes` table/admin API/seeder. Replace
   `SizeId` with three numeric fields (width, height, depth in cm). Shop filters become width /
   height / depth ranges (not size IDs). Details show dimensions instead of size chips. Order-item
   size name fields need a replacement (e.g. formatted dimensions string).

8. **Category reorder by drag-and-drop.** Remove reliance on a manual `sortOrder` input. Need an
   endpoint (or upsert payload) to set order among siblings after drag on the list and on create
   (among siblings). List already returns `childCount` / `sortOrder`.

9. **Fabrics (Штоф).** New article-level multi-select of colors (fabric options). Shop details:
   own section; customer must pick one when fabrics exist. Persist fabric color id on cart line
   and order item (no price effect). Cart today stores only `variantId` + `quantity` — contract
   must widen (and checkout / order item DTOs).

10. **SKU auto-generation + optional custom SKU.** Server generates SKU per variant; optional
    custom SKU field linked to it. Admin form stops requiring a hand-typed SKU as the only path.

11. **Category-scoped filter options.** `FilterOptions` (or list query) must return only values
    that exist on articles in the current category: colors, price min/max, dimension ranges,
    in-stock. Frontend hides any filter with fewer than two values.

12. **Search suggestions (articles + categories).** Header search needs a suggest endpoint (or
    query) returning articles and categories in MK/EN. Admin articles list already has search;
    categories list needs search support if not covered by existing list.

13. **Duplicate checks.** Server already has some `NameAlreadyExists` / SKU checks. Need
    consistent create/edit duplicate checks (and ideally a lightweight check endpoint or clear
    error codes) for categories, articles, promotions, colors, and other create-form entities so
    the UI can show inline errors.

14. **Image crop/fill validation.** Admin editor exports exact fixed pixels (articles 3:2,
    promotions 3:1) with optional fill color for letterboxing. Server must accept the fill and
    validate dimensions/ratio (reject wrong ratio).

15. **Split structure Material vs FabricMaterial.** `Material` = furniture structure (wood, metal)
    — article-level only via `materialIds` / `ArticleMaterial`; never on the variant combo.
    New `FabricMaterial` entity (material of the fabric: cotton, linen, …) with admin CRUD at
    `/api/admin/FabricMaterials`, article-level `fabricMaterialIds`, and variant axis
    `fabricMaterialId` (with `fabricId` + `colorId`). Unique combo =
    `(ArticleId, FabricMaterialId, FabricId, ColorId)`. Shop details:
    `availableFabricMaterials` + variant `fabricMaterialId`/`fabricMaterialName`. Cart/order
    Cart/priced lines use `fabricMaterialName` (not `materialName`). Order-item snapshots may
    still expose a localized `material` string filled from the fabric material.
    Remove any variant `MaterialId` if it was wired to structure materials.
16. **Search: match plurals / word forms (2026-10-30).** `GET /api/articles?search=` (and
    `GET /api/catalog/suggest`) only match the typed text as a substring, so "chairs" finds no
    "Bitola Chair", and "каучи" finds no articles while "кауч" does. The catalog search box (in
    the filters column) shows whatever the API returns (no matching in React), so the fix is
    server side: e.g. match each word as a prefix and also try the query with a common plural
    ending stripped (EN `-s`/`-es`; MK `-и`, `-ови`, `-иња`), or use SQL Server full-text search
    with the inflectional forms. The header no longer calls `/api/catalog/suggest`.

#### Exact contract the frontend now codes against (2026-10-25)

The UI and `npm run dev:mock` already use these shapes (see `types/catalog.ts`, `adminCatalogApi.ts`,
`cartApi.ts`, and `lib/api/mock*.ts`). Anything the server does differently needs a one-line
adjustment on the frontend, so please tell us.

- `GET /api/filter-options?category={slug}` → `{ colors: [{id,name,hexCode}], width|height|depth|price: {min,max} }`
  scoped to the category (a main category includes its subcategories). Removed: `sizes`, `angles`.
- `GET /api/articles` query: `minWidth|maxWidth|minHeight|maxHeight|minDepth|maxDepth` (cm), `colorIds`,
  `minPrice`, `maxPrice`, `inStock`. Removed: `sizeIds`, `angleIds`. Card DTO gets
  `colorImages: [{colorId, images:{thumbnail,card,full}}]` (optional, used with `?color=`).
- `GET /api/articles/{slug}`: variants carry `width,height,depth` (cm, nullable), `isDefault`,
  optional `images`; the article has `gallery: images[]` (3:2) and `fabrics: [{id,name,hexCode}]`.
  Removed: `availableSizes`, `availableAngles`, variant `sizeId`/`angleId`.
- Cart lines: `{variantId, quantity}` on price / validate / place order (no `fabricColorId` — fabric is part of
  the variant combination). Priced lines return `fabricMaterialName`, `fabricName`, `colorName`, `dimensions`.
  Order items snapshot material / fabric / color / dimensions for history (`material` = fabric material).
- Admin articles: `POST/PUT` body has article-level `width|height|depth|price`, `materialIds` (structure),
  `fabricMaterialIds` (material of the fabric), `fabricIds`, `colorIds`, `specifications: {key,value}[]`, and
  variants with `name?`, `fabricMaterialId?`, `fabricId?`, `colorId?`, `customPrice?`, `customWidth|Height|Depth?`,
  `customSku?`, `isDefault`, `imageId`. Structure `Material` is article-only (not on variants). No stock.
  Response returns `images: [{id,thumbUrl,cardUrl,fullUrl,sortOrder}]` and variants (including generated `sku`
  and effective price/dims). Admin CRUD: `/api/admin/Materials`, `/api/admin/FabricMaterials`, `/api/admin/Fabrics`.
  Fabrics admin page can also quick-create fabric materials and colors.
- Admin categories: `POST/PUT` body has no `sortOrder` (a new category goes last among its siblings);
  `PUT /api/admin/Categories/reorder` with `{ parentId: number|null, orderedIds: number[] }`.
- Optional `GET /api/admin/{Articles|Categories|Colors|Promotions}/exists?field=name|slug|sku&value=&excludeId=&parentId=`
  → `{ exists: boolean }`. If missing, the frontend relies on `NameAlreadyExists` / `SlugAlreadyExists` /
  `SkuAlreadyExists` from save.
- Search suggestions use the existing `GET /api/articles?search=` and `GET /api/categories`; no new endpoint.
- Promotion banner uploads are 1800×600 and article images 1200×800 (the editor exports exact pixels).

## Scope readiness (frontend vs current code, 2026-10-25)

Read against the live frontend + current API shapes. Status: **blocked on backend for most of it**;
admin/shop UI can be redesigned in parallel with mocks.

| Area | Current | Needed |
|------|---------|--------|
| Article images | 1 image, upload after save, no crop editor | Gallery on create, 3:2 frame + zoom/drag/fill editor, variant image + gallery pick |
| Default variant | None | Default checkbox → article default image/color |
| Shop card by color | Always default article image; link is `/articles/:slug` | Color-matched image; link preselects color (query) |
| Details gallery | Single `ArticleImage` 4:5 | Main follows variant; slider of all article images + arrows |
| Home banners | After New Arrivals | Directly under hero |
| Aspect ratios | Cards/details 4:5; banner 16:9 | Articles 3:2; promotions 3:1 |
| Categories admin | Inline create/edit on one page + sortOrder input | List like articles + Create page; DnD order; subcats in dropdown; Subcategories count column |
| Article category | Flat `<select>` | Category + searchable Subcategory when children exist |
| Angles | Full stack (admin, variant, filter, details) | Remove completely (frontend + needs backend #6) |
| Sizes | Option table + chips/filter | W/H/D cm inputs on variant; range filters (backend #7) |
| My Orders in admin | Shop header still shows My Orders for any signed-in user incl. Admin; admin nav has Orders (management) | Clarify: hide shop “My Orders” for Admin role? (frontend-only if so) |
| Color form | Hex text field | Color picker fills hex |
| Variant color | Raw `<select>` | Searchable dropdown (MK+EN) |
| Fabrics | None | Multi-select colors + details section + cart/order (backend #9) |
| Specs | `attributes` on API/details; **no admin UI** to edit rows | Specs section (label/value rows) on create/edit; already shown on details |
| SKU | Required manual | Auto + optional custom (backend #10) |
| Bilingual inputs | Separate MK / EN fields | One field + MK/EN language toggle above |
| Searchable dropdowns | Mostly native selects | Searchable; search in MK and EN |
| Duplicate UX | Some server errors only | Inline + server for create entities |
| Catalog filters | Global colors/sizes/angles | Category-scoped; hide if &lt;2 values; W/H/D ranges |
| Header search | Home intro search only → catalog `?search=` | Suggestions for articles + categories |

**Frontend-only slices** (can start without waiting): remove angles/sizes admin routes & nav &
filters/pickers (against mock); move banners under hero; categories list/create UX shell; bilingual
field + searchable select components; image crop editor UI (export blob); hide My Orders for Admin
if that is the intent; wire specs rows to existing `attributes`; aspect-ratio CSS to 3:2 / 3:1.

**Do not change without collaborator:** anything under `src/`, cart persist shape rules beyond
what the API accepts, generated OpenAPI types, image upload endpoints.
