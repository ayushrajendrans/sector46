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
- [ ] Stage 6 — polish, performance, a11y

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
