# DealFlow MVP

DealFlow is a beginner-friendly real estate SaaS MVP built with Next.js. It lets users search properties, analyze rental deals, score opportunities, and save deals to their own account.

## Features

- Next.js app router
- Secure RentCast search through `/api/search-deals`
- Supabase email/password authentication
- Per-user saved deals with Supabase
- Deal score, cash flow, cash-on-cash return, house hack cost, and offer guidance
- Vercel-ready environment variable setup

## Run Locally

```bash
npm install
npm run dev
```

Open:

```bash
http://localhost:3000
```

## Environment Variables

Copy `.env.example` to `.env.local` and fill in:

```bash
RENTCAST_API_KEY=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

## Supabase Setup

Run the SQL in `supabase/schema.sql` inside the Supabase SQL editor.

It creates the `saved_deals` table and row level security policies.

## Verify

```bash
npm run build
```

## Deploy To Vercel

1. Push the project to GitHub.
2. Import the repository into Vercel.
3. Add the environment variables from `.env.example`.
4. Deploy.

## Notes

The RentCast API key is only used on the server. Do not put it in browser JavaScript.
