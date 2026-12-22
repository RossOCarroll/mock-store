# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Mock Store is a mock e-commerce store selling womenswear, built with React 19 and Vite. It is a single page: `App.tsx` renders `AnnouncementBar` (rotating messages), `Header`, `Hero` (slideshow), `CollectionTabs` (Bestsellers / New In / Outlet tabs over a `ProductGrid`, with "Load more"), `FeatureBanner` and `CartDrawer`, all inside `ProductsProvider` and `CartProvider`. Products come from Supabase. There is no routing, checkout or login yet, so account, the Checkout and View bag buttons, and all nav, category, info and social links (they point to `#shop`) are placeholders.

The layout is modeled on Shopify's Avante theme ("Adelle" preset): a header laid over a full-width hero, pill buttons, a burnt-orange accent, a sans-serif interface with uppercase letter-spaced labels, and large uppercase serif display headlines. It is our own implementation. Don't copy that theme's code, logo, copy or images.

## Commands

- `npm install`: install dependencies
- `npm run dev`: start the Vite dev server with HMR
- `npm run build`: type-check (`tsc -b`), then production build to `dist/`
- `npm run preview`: serve the production build
- `npm run typecheck`: type-check only
- `npm run lint`: run ESLint (with typescript-eslint) across the repo

No test runner is set up. If tests are needed, Vitest fits the existing Vite setup.

## Architecture and conventions

- TypeScript in strict mode (`.ts`, and `.tsx` for components), ES modules. Vite only strips types; `tsc -b` does the checking, using `tsconfig.app.json` for `src/` and `tsconfig.node.json` for `vite.config.ts`. Imports include the `.ts`/`.tsx` extension, and type-only imports use `import type` (`verbatimModuleSyntax`).
- Shared domain types (`Product`, `CartState`, the `CartAction` union, `CartContextValue`, etc.) live in `src/types.ts`. Component props are typed inline or with a local `...Props` interface. Data from localStorage is parsed as `unknown` and narrowed with type guards in `CartProvider.tsx`.
- Entry point: `index.html` loads `src/main.tsx`, which mounts `<App />` in `StrictMode` into `#root` and imports the global styles from `src/index.css`.
- ESLint uses the flat config (`eslint.config.js`) with `react-hooks` and `react-refresh` rules. `react-refresh` warns when a component file also exports things that aren't components, so keep each component file to component exports only, for HMR to work.
- Static assets that are served as-is go in `public/`.
- Catalog: products live in the Supabase `products` table, defined and seeded by the SQL in `supabase/migrations/` (public read-only through row-level security). `fetchProducts()` in `src/data/products.ts` loads the rows and maps them from snake_case to `Product`; `ProductsProvider` fetches once, and components read `{ products, productsById, status, retry }` with `useProducts()`. Always handle the `loading` and `error` statuses. A schema change needs a new migration file and an update to `src/lib/database.types.ts`.
- Supabase: `getSupabase()` in `src/lib/supabase.ts` returns the shared client, configured by `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in `.env.local` (not committed; template in `.env.example`). `VITE_` variables are public, so never put the secret/`service_role` key there.
- Data lives in `src/data/`: `products.ts` (`fetchProducts()` and `isOnSale()`), `collections.ts` (tab definitions; each has a `select(products)` function) and `heroSlides.ts` (hero content, image paths and `objectPosition`).
- Cart: the state logic is a pure reducer in `src/context/cartReducer.ts`. State is `{ items, discountCode, note, isOpen }`, and a line is one product in one color, `{ key: "productId:color", productId, color, quantity }`, capped at `MAX_QUANTITY`. Adding opens the drawer. `CartProvider.tsx` derives `lines`, `count`, `bagTotal` (before discount), `discount` (`{ code, description, amount, shortfall }`) and `subtotal` (after discount). It also validates discount codes in `applyDiscount()`, which returns `{ ok, error }`, and saves `{ items, discountCode, note }` to localStorage under `mock-store-cart`, validated on load. Items whose product is sold out or missing are left out of `lines`; until the catalog loads `lines` is empty and `hasPendingItems` says whether saved items are waiting. Components read the cart with `useCart()` from `src/hooks/useCart.ts`. The context object, provider and hook are in separate files to satisfy `react-refresh`.
- Discount codes and their math are in `src/data/discounts.ts` (demo codes: `WELCOME10`, `SUMMER25`).
- `MenuDrawer` (left side, opened by the header's menu and search buttons) holds live product search (`src/utils/searchProducts.ts`, where every query word must match) and the category, info and social links from `src/data/navigation.ts`. Clicking a search result closes the menu and opens that product's `QuickView`, so only one dialog is open at a time.
- Modals (`CartDrawer`, `MenuDrawer`, `QuickView`) use `useDialog()` from `src/hooks/useDialog.ts`: it moves focus in, traps Tab, closes on Escape, locks body scroll and restores focus. Its `onClose` must be stable (`useCallback` or a cart action). `CartDrawer` and `MenuDrawer` stay mounted and are `inert` while closed. `QuickView` mounts only while open, rendered through a portal.
- Product UI parts are shared between cards and the quick view: `ProductBadges`, `ProductPrice`, `Swatches` and `QuantityStepper`. Cards show quick view and quick add as round buttons on hover or focus, always visible on touch devices. The global `.round-button` class (with `--dark`, `--light` and `--accent` modifiers) is in `index.css`.
- Store-wide settings (e.g. `FREE_SHIPPING_THRESHOLD`, in cents) live in `src/data/store.ts`.
- Prices are integer **cents**; display them with `formatPrice()` from `src/utils/formatPrice.ts`, never by dividing inline. A product is on sale when it has a `compareAtPrice` above `price`. Each product has an `image` (a square photo in `public/images/products/` showing its first color) and an `emoji` fallback; render both through `ProductImage`, which fills a `position: relative` container. `colors` holds swatches as `{ name, hex }`.
- Each component in `src/components/` imports its own CSS file and uses BEM-style class names (`.product-card__price`). Icons are inline SVG components in `Icons.tsx` that use `currentColor`.
- Theme tokens are CSS custom properties in `src/index.css`: colors (`--bg`, `--surface`, `--surface-alt`, `--text`, `--muted`, `--border`, `--accent`, `--accent-contrast`) with a dark-mode override, fonts (`--font-sans` = DM Sans for the interface, `--font-serif` = Cormorant Garamond for display headlines only), and `--announcement-height`. Fonts load from Google Fonts in `index.html`. Use these variables, not hard-coded values (the white-on-photo hero and banner styles are the exception).
- Shared classes in `index.css`: `.container`, `.section`, `.visually-hidden`, and the pill `.button` with the modifiers `--outline`, `--light` and `--ghost-light`.
- The header is `position: absolute` and transparent over the hero, and switches to `.header--solid` (fixed, with a background) once `scrollY` passes the announcement bar height. `SOLID_AFTER_PX` in `Header.tsx` must stay equal to `--announcement-height`.
- Auto-rotating elements (hero, announcement bar) restart their timer on manual navigation and don't auto-rotate under `prefers-reduced-motion`.
- Photos live in `public/images/` and are referenced as `/images/...`. Hero images are landscape, about 2000px wide; each slide sets `objectPosition` and `align` (center/left/right) so the text sits on empty space, not the subject.
- Interactive elements get stable `data-testid`s (e.g. `product-card-{id}`, `add-to-bag-{id}`, `tab-{id}`, `load-more`, `hero-cta-primary`).
