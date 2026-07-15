-- NoteStack Supabase Schema
-- Run this entire script in the Supabase SQL Editor

-- ============================================================
-- EXTENSIONS
-- ============================================================
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- TABLES
-- ============================================================

-- Profiles (1:1 with auth.users)
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT UNIQUE NOT NULL,
  full_name TEXT,
  college TEXT,
  branch TEXT,
  bio TEXT CHECK (bio IS NULL OR char_length(bio) <= 160),
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Notes
CREATE TABLE public.notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  subject TEXT NOT NULL,
  chapter TEXT,
  branch TEXT,
  semester INTEGER CHECK (semester IS NULL OR (semester >= 1 AND semester <= 8)),
  college TEXT,
  university TEXT,
  file_url TEXT,
  preview_url TEXT,
  price INTEGER NOT NULL DEFAULT 0,
  downloads INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Downloads
CREATE TABLE public.downloads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  note_id UUID NOT NULL REFERENCES public.notes(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Follows
CREATE TABLE public.follows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  follower_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  following_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT follows_unique UNIQUE (follower_id, following_id),
  CONSTRAINT follows_no_self CHECK (follower_id <> following_id)
);

-- ============================================================
-- INDEXES
-- ============================================================
CREATE INDEX notes_status_idx ON public.notes(status);
CREATE INDEX notes_seller_id_idx ON public.notes(seller_id);
CREATE INDEX notes_branch_idx ON public.notes(branch);
CREATE INDEX notes_semester_idx ON public.notes(semester);
CREATE INDEX notes_created_at_idx ON public.notes(created_at DESC);
CREATE INDEX notes_downloads_idx ON public.notes(downloads DESC);
CREATE INDEX downloads_user_id_idx ON public.downloads(user_id);
CREATE INDEX downloads_note_id_idx ON public.downloads(note_id);
CREATE INDEX follows_follower_id_idx ON public.follows(follower_id);
CREATE INDEX follows_following_id_idx ON public.follows(following_id);
CREATE INDEX profiles_username_idx ON public.profiles(username);

-- ============================================================
-- HELPERS
-- ============================================================

-- Auto-create profile row is handled from the app on signup.
-- Optional: trigger to keep auth.users and profiles in sync on delete (via ON DELETE CASCADE).

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.downloads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.follows ENABLE ROW LEVEL SECURITY;

-- -------------------- PROFILES --------------------
-- Anyone can read all profiles
CREATE POLICY "profiles_select_all"
  ON public.profiles FOR SELECT
  USING (true);

-- Users can insert their own profile (on signup)
CREATE POLICY "profiles_insert_own"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- Only owner can update own profile
CREATE POLICY "profiles_update_own"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- -------------------- NOTES --------------------
-- Anyone can read approved notes METADATA (file_url is hidden via column privilege / view pattern).
-- We expose file_url only to authenticated users via a separate SELECT policy that includes file_url.
--
-- Strategy: use a restricted SELECT for anon that excludes file_url by never granting SELECT on
-- file_url to anon, then grant authenticated full row select on approved notes + own notes.

-- Revoke default privileges and re-grant carefully
REVOKE ALL ON public.notes FROM anon, authenticated, public;
GRANT SELECT (
  id, seller_id, title, description, subject, chapter, branch, semester,
  college, university, preview_url, price, downloads, status, created_at
) ON public.notes TO anon;

GRANT SELECT ON public.notes TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.notes TO authenticated;

-- Anon: can only see approved notes (metadata columns granted above)
CREATE POLICY "notes_select_approved_anon"
  ON public.notes FOR SELECT
  TO anon
  USING (status = 'approved');

-- Authenticated: can read approved notes (including file_url) OR own notes (any status)
CREATE POLICY "notes_select_authenticated"
  ON public.notes FOR SELECT
  TO authenticated
  USING (
    status = 'approved'
    OR seller_id = auth.uid()
  );

-- Only seller can insert their own notes
CREATE POLICY "notes_insert_own"
  ON public.notes FOR INSERT
  TO authenticated
  WITH CHECK (seller_id = auth.uid());

-- Only seller can update their own notes
CREATE POLICY "notes_update_own"
  ON public.notes FOR UPDATE
  TO authenticated
  USING (seller_id = auth.uid())
  WITH CHECK (seller_id = auth.uid());

-- Only seller can delete their own notes
CREATE POLICY "notes_delete_own"
  ON public.notes FOR DELETE
  TO authenticated
  USING (seller_id = auth.uid());

-- Safe download counter (authenticated users can bump downloads on approved notes only)
CREATE OR REPLACE FUNCTION public.increment_note_downloads(note_uuid UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.notes
  SET downloads = downloads + 1
  WHERE id = note_uuid AND status = 'approved';
END;
$$;

GRANT EXECUTE ON FUNCTION public.increment_note_downloads(UUID) TO authenticated;

-- -------------------- DOWNLOADS --------------------
REVOKE ALL ON public.downloads FROM anon, authenticated, public;
GRANT SELECT, INSERT ON public.downloads TO authenticated;

CREATE POLICY "downloads_select_own"
  ON public.downloads FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "downloads_insert_own"
  ON public.downloads FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

-- -------------------- FOLLOWS --------------------
REVOKE ALL ON public.follows FROM anon, authenticated, public;
GRANT SELECT ON public.follows TO anon, authenticated;
GRANT INSERT, DELETE ON public.follows TO authenticated;

-- Anyone can read follows (for counts)
CREATE POLICY "follows_select_all"
  ON public.follows FOR SELECT
  USING (true);

-- Authenticated users can insert their own follows (no self-follow enforced by CHECK)
CREATE POLICY "follows_insert_own"
  ON public.follows FOR INSERT
  TO authenticated
  WITH CHECK (
    follower_id = auth.uid()
    AND follower_id <> following_id
  );

-- Authenticated users can delete their own follows
CREATE POLICY "follows_delete_own"
  ON public.follows FOR DELETE
  TO authenticated
  USING (follower_id = auth.uid());

-- ============================================================
-- STORAGE BUCKET: notes-files
-- ============================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'notes-files',
  'notes-files',
  false,
  52428800, -- 50MB
  ARRAY['application/pdf']
)
ON CONFLICT (id) DO UPDATE SET
  public = false,
  file_size_limit = 52428800,
  allowed_mime_types = ARRAY['application/pdf'];

-- Storage policies
CREATE POLICY "notes_files_upload_authenticated"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'notes-files');

CREATE POLICY "notes_files_update_own"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'notes-files' AND auth.uid()::text = (storage.foldername(name))[1])
  WITH CHECK (bucket_id = 'notes-files' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "notes_files_delete_own"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'notes-files' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "notes_files_download_authenticated"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (bucket_id = 'notes-files');

-- ============================================================
-- PROFILES GRANT
-- ============================================================
GRANT SELECT ON public.profiles TO anon, authenticated;
GRANT INSERT, UPDATE ON public.profiles TO authenticated;

-- Done!
-- After running:
-- 1. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env
-- 2. Approve notes by setting status = 'approved' in the Table Editor
