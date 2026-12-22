# Mock Store

A mock e-commerce store built with React, TypeScript, Vite and Supabase.

## Getting started

```bash
npm install
cp .env.example .env.local   # then fill in your Supabase URL and publishable key
npm run dev
```

Products come from a [Supabase](https://supabase.com) (Postgres) table. To set up a new project, run the SQL in `supabase/migrations/` in the Supabase SQL editor.

## Scripts

- `npm run dev` – start the dev server
- `npm run build` – build for production
- `npm run preview` – preview the production build
- `npm run lint` – run ESLint
