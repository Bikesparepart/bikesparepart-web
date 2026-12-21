# bikesparepart web storefront

The customer website for Motospare. It offers the same shopping features as the Flutter app in `../mobile`, and it uses the same NestJS API in `../backend`.

| | |
| --- | --- |
| Framework | Next.js 16 (App Router, Turbopack), React 19, TypeScript (strict) |
| Styling | Tailwind CSS 4 with the bikesparepart tokens (Canary `#FFD60A` on Ink Black `#0A0A0B`), light and dark themes |
| Data | TanStack Query 5 |
| Forms | react-hook-form + zod 4 |
| UI | Radix primitives, Phosphor duotone icons, sonner toasts, Inter + Archivo (self-hosted) |
| Tests | Vitest |

## Run it

1. Start PostgreSQL and the API as the root README describes. The API should answer on `http://localhost:3000/api/v1`.
2. Configure and start the website:

   ```bash
   cd Web-application
   cp .env.example .env.local     # set API_BASE_URL if the API is not on localhost:3000
   npm install
   npm run dev                    # http://localhost:3002
   ```

For a production build, run `npm run build`, then `npm start`.

| Variable | Default | Meaning |
| --- | --- | --- |
| `API_BASE_URL` | `http://localhost:3000/api/v1` in development | The NestJS API, including `/api/v1`. **Required in production.** The server reads it; the browser never sees it. |

The API needs no CORS settings for this site. The browser talks only to the Next.js server, and that server calls the API.

### Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Dev server on port 3002 |
| `npm run build` / `npm start` | Production build and server |
| `npm run typecheck` | `next typegen` + `tsc --noEmit` |
| `npm run lint` | ESLint (Next core-web-vitals + TypeScript) |
| `npm test` | Vitest unit tests |

> **Windows note:** if `npm run …` reports `Node.js 19.x` is too old, a `node` npm package is installed in a parent folder (for example `C:\Users\<you>\node_modules`) and npm puts it first on `PATH`. Run `npm uninstall node` in that folder.

## Product images

A part shows its uploaded photo (`imageUrl`) when it has one. Otherwise it shows a studio-style render of its part type from `public/parts/*.svg`, picked by `partIllustration()` in `src/lib/catalog.ts`. Both sit on the same studio backdrop (`.studio-well` in `globals.css`).

The renders are original artwork made by a script, not manufacturer images. To change one, edit `scripts/generate-part-renders.mjs` and run:

```bash
node scripts/generate-part-renders.mjs
```

## Features (parity with the mobile app)

| Mobile | Web route |
| --- | --- |
| Home: hero, vehicle picker, promotions, assemblies, popular parts, recently viewed | `/` |
| Categories (assemblies, filtered to the selected bike) | `/categories` |
| Catalogue: search, assembly and quality filters, sort, paging, diagram plates with callouts | `/catalog` (`/search` redirects here) |
| Part detail: fitment check for the selected bike, compatible models, specs, add to cart, buy now, wishlist | `/parts/[id]` |
| Wishlist and recently viewed (stored on the device) | `/wishlist` |
| Cart: quantities, server quote, promo code (`KBS10`), standard or express delivery | `/cart` |
| Checkout: address, delivery speed, UPI / card / COD / garage credit, order placement (no online payment is taken; the order is placed with payment pending, as in the app) | `/checkout` |
| My garage: add bikes, set the primary bike, nickname, remove | `/garage` |
| Orders: history, status timeline, line items, price breakdown | `/orders`, `/orders/[id]` |
| Account: profile edit, sign out | `/account` |
| Settings: light, dark or system theme | `/settings` |
| Login and signup (Indian mobile number + password) | `/login`, `/signup` |

Differences from the app:

- **Browsing needs no account.** The catalogue, part pages and wishlist are public. Cart, checkout, garage, orders and account need a login, and a guest who adds to the cart is sent to log in and then returned.
- **No biometric unlock.** The web session is a pair of httpOnly cookies instead.
- The selected bike, wishlist, recently viewed parts and checkout preferences are kept in `localStorage`. Signing out removes them.

## How it works

```
Browser ──same origin──▶ Next.js server ──Bearer token──▶ NestJS API (/api/v1)
          /api/auth/*        (route handlers)
          /api/backend/*
```

- **Tokens never reach JavaScript.** `/api/auth/login` and `/api/auth/signup` exchange credentials with the API. The server stores the access token in `msp_at` (httpOnly, path `/`) and the refresh token in `msp_rt` (httpOnly, path `/api/auth`). A non-secret marker cookie, `msp_s`, lets `src/proxy.ts` redirect guests away from protected pages.
- **Same-origin proxy.** `/api/backend/*` forwards to the API with the bearer token attached. Only the customer resources are allowed: `brands`, `models`, `assemblies`, `parts`, `fitment`, `promotions`, `garage`, `cart`, `orders`, `users`. Admin and auth endpoints return 404.
- **CSRF.** Cookies are `SameSite=Lax`. Every state-changing request must also carry the `x-msp-web: 1` header and come from the same origin, or it is refused with 403.
- **Refresh.** On a 401, the client calls `/api/auth/refresh` once, even when several requests fail together, and then retries. The server also collapses concurrent refreshes that use the same refresh token, because the API revokes a session when a refresh token is reused.
- **Prices come from the server.** Cart totals, discounts and shipping always come from `POST /cart/quote`. The site never computes a price itself.

### Layout

```
src/
  app/            routes: (shop) storefront, (auth) login/signup, api/auth, api/backend
  features/       one folder per area: home, catalog, cart, account, auth
  components/     ui primitives, shell (header, footer, mobile nav), catalog widgets
  hooks/          session, catalogue, vehicle, garage, cart, orders
  lib/            api client, session cookies, stores, validation, formatting, catalogue helpers
  proxy.ts        route guard
public/parts/     part renders (generated)
scripts/          generate-part-renders.mjs
```

## Checks

- `tsc --noEmit` and ESLint report no errors or warnings.
- Vitest: 17 tests pass.
- `next build` succeeds.
- An end-to-end run against a local seeded database passed:
  - guest browsing and the proxy guards (allow-list, CSRF header, cross-origin, protected-page redirect);
  - signup, garage, fitment and plates;
  - cart, quote, `KBS10` and an invalid promo code;
  - COD order placement, the order list and order detail, and profile update;
  - every page rendering, a real 404 for unknown parts, silent token refresh, logout and wrong-password login.
