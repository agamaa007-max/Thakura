# Supabase Setup Guide for Thakura

1. **Create a Supabase Project**
   - Sign in to https://supabase.com and create a new PostgreSQL project.
   - Choose a region closest to your primary international customers.

2. **Run Database Migrations**
   Run the SQL files in order inside the Supabase **SQL Editor** (or via Supabase CLI `supabase db push`):
   1. `supabase/migrations/001_initial_schema.sql`
   2. `supabase/migrations/002_functions_and_triggers.sql`
   3. `supabase/migrations/003_rls_policies.sql`

3. **Verify Authentication Settings**
   - Go to **Authentication → URL Configuration**.
   - Set **Site URL** to your frontend URL (e.g. `https://app.your-domain.com` or `http://localhost:5173`).
   - Add Redirect URLs:
     - `http://localhost:5173/reset-password`
     - `http://localhost:5173/verify-email`
     - `https://your-domain.com/reset-password`
     - `https://your-domain.com/verify-email`
   - Ensure **Confirm Email** is enabled for production.

4. **Verify Storage Bucket**
   - `003_rls_policies.sql` creates a **private** bucket named `documents` with a 10MB limit and PDF/PNG/JPEG/WebP allowlist.
   - Never make this bucket public; all document reads use short-lived signed URLs via the backend.

5. **Copy Credentials**
   - From **Settings → API**:
     - `Project URL` → `SUPABASE_URL` (backend) and `VITE_SUPABASE_URL` (frontend)
     - `anon / publishable key` → `SUPABASE_ANON_KEY` (backend) and `VITE_SUPABASE_ANON_KEY` (frontend)
     - `service_role key` → `SUPABASE_SERVICE_ROLE_KEY` (**BACKEND ONLY — NEVER put in frontend/.env!**)
