# EmDash Shop Plugin Repository

This repository is a standalone test build of the EmDash Shop plugin so you can deploy it to your Cloudflare test account and run it on `bru.lol` even where the default EmDash install is not available.

## What this repo contains

- EmDash shop admin page: `/emdash-shop`
- EmDash storefront page: `/shop`
- Worker-friendly API routes under `/api/emdash-shop/*` and `/api/shop/*`
- D1 migration for products, variants, orders, and settings
- Australia Post shipping adapter + generic national carrier adapter template

## 1) Create GitHub repository and push

Run these commands from this folder:

```bash
git init
git add .
git commit -m "Initial EmDash shop plugin test repo"
git branch -M main
git remote add origin https://github.com/<your-user>/emdash-shop-plugin-repo.git
git push -u origin main
```

## 2) Cloudflare setup for test account

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create D1 database in your new account:
   ```bash
   npx wrangler d1 create emdash-shop-db
   ```
3. Copy the returned `database_id` into `wrangler.jsonc`.
4. Apply migration:
   ```bash
   npx wrangler d1 execute emdash-shop-db --file=./migrations/0001_emdash_shop.sql
   ```
5. Login and deploy:
   ```bash
   npx wrangler login
   npx wrangler deploy
   ```

## 3) Route/domain notes for `bru.lol`

- `wrangler.jsonc` currently includes:
  - `pattern: "bru.lol/*"`
  - `zone_name: "bru.lol"`
- In Cloudflare DNS for `bru.lol`, ensure the Worker route is active after deploy.

## 4) Verify plugin in browser

- `https://bru.lol/emdash-shop` to create products and set carrier/settings
- `https://bru.lol/shop` to run checkout flow

## 5) Important constraints

- Stripe is scaffolded but not fully wired for payment capture/webhooks yet.
- Replace `REPLACE_WITH_D1_DATABASE_ID` in `wrangler.jsonc` before deploy.
- If you need a pure Worker-only runtime (without Next), this repo can be converted later to a direct Hono/Workers app.
