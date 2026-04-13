# EmDash Shop Plugin (Cloudflare Workers)

This implementation provides an EmDash-native shop plugin skeleton focused on strong product management, clean admin UX, and worker-first API routes.

## Included

- Product and variant data model with D1 persistence
- Admin APIs for product CRUD, bulk actions, orders, order status, settings
- Storefront APIs for public catalog, shipping quotes, order creation
- Shipping adapter layer
  - Australia Post adapter (live PAC API when key configured)
  - Generic national-carrier adapter template (POST endpoint contract)
- Admin UI at `/emdash-shop`
  - Products tab (create/edit/list)
  - Orders tab (status workflow)
  - Shipping tab (carrier config)
  - Settings tab (store/tax/stripe keys)
- Storefront UI at `/shop`
  - Product listing and cart
  - Shipping quote flow
  - Order creation flow

## Files

- Domain and DB:
  - `src/emdash-shop/types.ts`
  - `src/emdash-shop/schemas.ts`
  - `src/emdash-shop/db.ts`
  - `src/emdash-shop/pricing.ts`
  - `src/emdash-shop/shipping.ts`
  - `src/emdash-shop/server.ts`
- APIs:
  - `src/app/api/emdash-shop/**`
  - `src/app/api/shop/**`
- UI:
  - `src/app/emdash-shop/page.tsx`
  - `src/app/shop/page.tsx`
- D1 migration:
  - `migrations/0001_emdash_shop.sql`

## Cloudflare Setup

1. Bind D1 as `EMDASH_DB` in your Worker configuration.
2. Apply migration:
   - `wrangler d1 execute <DB_NAME> --file=./migrations/0001_emdash_shop.sql`
3. Configure carrier and stripe settings in `/emdash-shop`.

## Notes

- Stripe integration is intentionally scaffolded as Stripe-first (order flow returns setup-required until payment capture webhooks are wired).
- Typecheck currently fails at workspace level due to unrelated pre-existing errors in other project folders (`cueism-video`, `woork`, etc.).
