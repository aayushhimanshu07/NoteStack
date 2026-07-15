# NoteStack

Notes marketplace for students — built with React, Vite, Tailwind CSS, and Supabase.

## Setup

### 1. Supabase

1. Create a free project at [supabase.com](https://supabase.com)
2. Open **SQL Editor** and run the full script in [`supabase/schema.sql`](./supabase/schema.sql)
3. Confirm the `notes-files` storage bucket exists (created by the SQL)
4. Under **Authentication → Providers → Email**, turn **off** “Confirm email” (signups use `username@notestack.fake`)
5. Copy your Project URL and anon key from **Settings → API**

### 2. Local env

```bash
cp .env.example .env
```

Fill in:

```
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=your_anon_key
```

### 3. Run

```bash
npm install
npm run dev
```

### 4. Deploy to Vercel

1. Push this repo to GitHub
2. Import in Vercel
3. Add the same `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` env vars
4. Deploy — `vercel.json` handles SPA rewrites

## Approving notes

In Supabase **Table Editor → notes**, set `status` from `pending` to `approved` (or `rejected`).

## Auth note

Accounts use username + password only. Internally the email is `username@notestack.fake`. There is no password recovery.
