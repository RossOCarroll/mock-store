# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Mock Store is a mock e-commerce store selling womenswear, built with React 19 and Vite. It is a single page: `App.jsx` renders `AnnouncementBar` (rotating messages), `Header`, `Hero` (slideshow), `CollectionTabs` (Bestsellers / New In / Outlet tabs over a `ProductGrid`, with "Load more") and `FeatureBanner`. There is no routing, cart state or backend yet, so the bag, search, account and menu buttons and all nav links are placeholders.

The layout is modeled on Shopify's Avante theme ("Adelle" preset): a header laid over a full-width hero, pill buttons, a burnt-orange accent, a sans-serif interface with uppercase letter-spaced labels, and large uppercase serif display headlines. It is our own implementation. Don't copy that theme's code, logo, copy or images.

## Commands

- `npm install`: install dependencies
- `npm run dev`: start the Vite dev server with HMR
- `npm run build`: production build to `dist/`
- `npm run preview`: serve the production build
- `npm run lint`: run ESLint across the repo

No test runner is set up. If tests are needed, Vitest fits the existing Vite setup.

## Architecture and conventions

- Plain JavaScript with JSX (`.jsx`), ES modules (`"type": "module"`). No TypeScript, although `@types/react` is installed for editor hints.
- Entry point: `index.html` loads `src/main.jsx`, which mounts `<App />` in `StrictMode` into `#root` and imports the global styles from `src/index.css`.
- ESLint uses the flat config (`eslint.config.js`) with `react-hooks` and `react-refresh` rules. `react-refresh` warns when a component file also exports things that aren't components, so keep each component file to component exports only, for HMR to work.
- Static assets that are served as-is go in `public/`.
- Data lives in `src/data/`: `products.js` (catalog, plus `isOnSale()`), `collections.js` (tab definitions; each has a `select(products)` function) and `heroSlides.js` (hero content, image paths and `objectPosition`).
- Prices are integer **cents**; display them with `formatPrice()` from `src/utils/formatPrice.js`, never by dividing inline. A product is on sale when it has a `compareAtPrice` above `price`. Products use an `emoji` field as a placeholder image; `colors` holds swatches as `{ name, hex }`.
- Each component in `src/components/` imports its own CSS file and uses BEM-style class names (`.product-card__price`). Icons are inline SVG components in `Icons.jsx` that use `currentColor`.
- Theme tokens are CSS custom properties in `src/index.css`: colors (`--bg`, `--surface`, `--surface-alt`, `--text`, `--muted`, `--border`, `--accent`, `--accent-contrast`) with a dark-mode override, fonts (`--font-sans` = DM Sans for the interface, `--font-serif` = Cormorant Garamond for display headlines only), and `--announcement-height`. Fonts load from Google Fonts in `index.html`. Use these variables, not hard-coded values (the white-on-photo hero and banner styles are the exception).
- Shared classes in `index.css`: `.container`, `.section`, `.visually-hidden`, and the pill `.button` with the modifiers `--outline`, `--light` and `--ghost-light`.
- The header is `position: absolute` and transparent over the hero, and switches to `.header--solid` (fixed, with a background) once `scrollY` passes the announcement bar height. `SOLID_AFTER_PX` in `Header.jsx` must stay equal to `--announcement-height`.
- Auto-rotating elements (hero, announcement bar) restart their timer on manual navigation and don't auto-rotate under `prefers-reduced-motion`.
- Photos live in `public/images/` and are referenced as `/images/...`. Hero images are landscape, about 2000px wide; each slide sets `objectPosition` and `align` (center/left/right) so the text sits on empty space, not the subject.
- Interactive elements get stable `data-testid`s (e.g. `product-card-{id}`, `add-to-bag-{id}`, `tab-{id}`, `load-more`, `hero-cta-primary`).
