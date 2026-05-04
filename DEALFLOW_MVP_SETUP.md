# DealFlow MVP Setup

DealFlow is now a Next.js MVP with secure RentCast search, Supabase auth, and per-user saved deals.

## Environment Variables

Create `.env.local` for local development and add the same values in Vercel.

```bash
NEXT_PUBLIC_SITE_URL=http://localhost:3000
RENTCAST_API_KEY=your_rentcast_api_key
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
```

Never expose `RENTCAST_API_KEY` or `SUPABASE_SERVICE_ROLE_KEY` in browser code.

## Supabase Table

Run `supabase/schema.sql` in the Supabase SQL editor. It creates:

- `saved_deals`
- row level security
- policies so users can only read, create, and delete their own saved deals

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Vercel Deployment

1. Push the project to GitHub.
2. Import it into Vercel.
3. Add all environment variables from `.env.example`.
4. Deploy.

The app uses `/api/search-deals` to call RentCast from the server, so the RentCast key is not exposed to users.
