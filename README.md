# SECTOR 46 — Web (Phase 1, frontend)

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start
```

## Build status
- [x] **Stage 1** — setup, brand tokens, fonts, header / mobile menu / footer, Lenis, custom cursor
- [x] Stage 2 — 3D hero (`HERO_MODE = 'sequence' | 'realtime'`)
- [x] Stage 3 — homepage sections
- [x] Stage 4 — shop, product page, cart drawer
- [x] Stage 5 — checkout UI, services, about, contact, account, search, 404
- [x] Stage 6 — polish, performance, a11y

## Structure
```
app/              routes (placeholder pages mark later stages)
app/fonts/        Orbitron (variable) + Poppins 400/500, self-hosted via next/font/local
components/ui     Button (clipped corner, sweep, magnetic), Logo, SPattern, SpeedStripes, SectionLabel, Icons
components/layout Header, MobileMenu, Footer, SmoothScroll (Lenis + GSAP ticker), Cursor
lib/api           ALL data access — swap bodies for real API calls in Phase 2
lib/data          mock JSON (site, navigation, categories; products in Stage 4)
store/            zustand: ui, cart (persisted), wishlist (persisted)
public/brand      logo PNGs extracted 1:1 from the brand PDF
```

## Brand rules in code
- Tokens live in `app/globals.css` (`@theme`): `bg-lime`, `bg-blue`, `bg-ink-900/800/700/600`, `font-display`, `.h1 .h2 .h3 .label .body`.
- Corners: `.cut-br`, `.cut-tl-br`, `.cut-tr` (45° cut, size via `--cut`).
- Logo clear space: header height = 3 × mark height (32px mark → 96px header; 24 → 72 on mobile).
- Cursor hooks: `data-cursor="drag"` shows DRAG, `data-cursor-label="VIEW"` shows any label.
- Reduced motion: Lenis, cursor and transitions switch off.

## Motion system
- **Preloader** (`components/layout/Preloader.tsx`): first visit per session only; the S draws in, 000→100 counter tied to real load, stripes wipe out. Skipped on repeat visits and with reduced motion (inline head script adds `no-preload`).
- **Page transitions** (`components/layout/PageTransition.tsx`): lime/blue/black diagonal wipe between routes. Opt a link out with `data-no-transition`.
- **Hero pin** uses CSS `position: sticky` inside a tall section (no layout shift); GSAP only scrubs progress.
- **Reveals** use IntersectionObserver (cheap); `RevealText` / `Reveal` / `Parallax` in `components/ui`.

## Performance notes
- No GPU (VMs, some office PCs, Lighthouse/PageSpeed) → `lib/gpu.ts` detects software WebGL and the hero keeps the pre-rendered poster (`public/media/hero-poster-*.webp`) instead of running Three.js.
- If you change the chain scene, regenerate the posters (screenshot the hero with the copy hidden) so the poster matches the 3D.
- Search loads lazily on first open and queries `GET /api/search?q=` (same contract for the Phase 2 backend).
- Local Lighthouse (production build, no GPU): desktop home 100 / mobile home 80–86, shop 80, product 91. Accessibility, best practices and SEO 100 on public pages (private pages are intentionally `noindex`).

## Production
```bash
npm run build && npm start
```
Set `NEXT_PUBLIC_SITE_URL` (used for canonical URLs, sitemap, JSON-LD, Open Graph).

**Launch switch:** the site is `noindex` until `NEXT_PUBLIC_ALLOW_INDEXING=true` is set in Vercel (Project → Settings → Environment Variables), then redeploy.

Live preview: https://sector46.vercel.app

## Admin panel (`/admin`) — design phase

Owner dashboard, separate from the storefront (own layout, `noindex`, disallowed in robots.txt).

| Route | What the owner does there |
|---|---|
| `/admin/login` | Email → 6-digit code sign-in |
| `/admin` | Revenue / orders / AOV / to-ship KPIs (7/30/90 days), daily sales chart, top products, recent orders, low stock, upcoming service |
| `/admin/orders`, `/admin/orders/[id]` | Filter + search + CSV export; status flow pending → paid → packed → shipped (courier + AWB) → delivered; cancel / refund; notes; timeline; printable GST invoice; WhatsApp / call customer |
| `/admin/products`, `/new`, `/[id]` | Search, filter, sort, bulk publish/draft/delete; full editor: photos (upload, drag-reorder, cover), price + MRP, sizes, colours, stock, labels, specs, bike fitment, draft/live, delete |
| `/admin/bookings` | Service requests by day; confirm → in progress → completed; WhatsApp confirmation |
| `/admin/customers` | Search, top spenders, profile + order history |
| `/admin/coupons` | % / flat codes, minimum order, usage limit, end date, pause |
| `/admin/settings` | Store details, order-alert email + CC, notification toggles, **email template previews** (new order → owner, confirmation, shipped), shipping, COD, demo reset |

Right now it runs on deterministic demo data kept in the browser (`store/admin.ts`). Screens only import from `lib/admin/api.ts`; every function there is marked `// TODO: Phase 2 –` with its Supabase replacement.

## Phase 2 — backend (Supabase)
- **Projects:** `sector46-test` (ap-south-1 Mumbai) now; a separate `sector46-live` at launch. Point Vercel env `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` at live then. Defaults in `lib/supabase/config.ts` = test project (publishable values only — secrets never go in code).
- **Schema:** `supabase/migrations/0001_init.sql` (products, orders, customers, bookings, coupons, settings, profiles/roles, RLS, `product-images` storage bucket). Seed: `supabase/seed.sql`.
- **Admins:** emails in `public.admin_emails` become admins on first sign-in (`insert into admin_emails values ('owner@…')`).
- **Storefront:** `lib/api` reads active products from Supabase (cached, tag `products`, falls back to bundled JSON). Admin saves call `POST /api/revalidate` (admin token required) so the store updates in seconds.
- **Admin:** `lib/admin/api.ts` → Supabase (email code / magic link sign-in, RLS writes, photos to Storage). `NEXT_PUBLIC_DATA_SOURCE=demo` brings back the offline demo.
