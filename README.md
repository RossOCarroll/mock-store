# Mock Store

A mock e-commerce store built with React, TypeScript, Vite and Supabase.

**Live demo:** https://rossocarroll.github.io/mock-store/

## Getting started

```bash
npm install
cp .env.example .env.local   # then fill in your Supabase URL and publishable key
npm run dev
```

## Features

- Category pages with filters and sorting, and a page for every product
- Product catalog, search, quick view and a slide-out bag with discount codes
- Sizes with stock counts; the last item can't be sold twice
- Customer login, with bags saved to the account and merged on login
- Stripe checkout in test mode, confirmed by a signed webhook, and order history
- Admin page for products, photo uploads and order statuses
- Row-level security throughout, and order totals calculated in the database

## Supabase setup

1. Run the files in `supabase/migrations/` in order in the Supabase SQL editor.
2. In the Auth URL settings, set the site URL to where the app runs, and add `http://localhost:5173/**` as a redirect URL.
3. Create an account in the app, then make it an admin in the SQL editor:
   ```sql
   insert into public.admins select id from auth.users where email = 'you@example.com';
   ```
4. Set up payments: in Stripe's test mode, copy the secret key and add a webhook endpoint at
   `https://<project-ref>.supabase.co/functions/v1/stripe-webhook` for the events `checkout.session.completed` and
   `checkout.session.expired`. Save both as Edge Function secrets in Supabase, `STRIPE_SECRET_KEY` and
   `STRIPE_WEBHOOK_SECRET`, then run `npx supabase login` and `npm run functions:deploy`.
5. Optional: `npm run images:upload` moves the starter product photos to Supabase storage.

## Scripts

- `npm run dev` – start the dev server
- `npm run build` – build for production
- `npm run preview` – preview the production build
- `npm run lint` – run ESLint
