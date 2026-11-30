-- ==============================================================================
-- DropZone Database Schema (PostgreSQL / Supabase)
-- ==============================================================================
-- How to use in Supabase:
--   1. Open your Supabase project -> SQL Editor -> New Query
--   2. Paste this entire file and click "Run"
--   3. Go to Storage -> Create a new bucket named "dropzone-files"
--      and make sure "Public bucket" is UNCHECKED (Private Bucket).
--
-- How to use in local PostgreSQL:
--   psql -U postgres -d dropzone -f supabase/schema.sql
-- ==============================================================================

-- Enable pgcrypto for gen_random_uuid() if not already enabled
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Main table for shared temporary files
CREATE TABLE IF NOT EXISTS public.shared_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  original_name TEXT NOT NULL,
  storage_path TEXT NOT NULL UNIQUE,
  file_size BIGINT NOT NULL CHECK (file_size > 0),
  mime_type TEXT NOT NULL,
  share_code TEXT NOT NULL UNIQUE,
  manage_token_hash TEXT NOT NULL,
  password_hash TEXT,
  expires_at TIMESTAMPTZ NOT NULL,
  max_downloads INTEGER CHECK (max_downloads IS NULL OR max_downloads > 0),
  download_count INTEGER NOT NULL DEFAULT 0 CHECK (download_count >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for fast lookups and expiration cleanup
CREATE INDEX IF NOT EXISTS idx_shared_files_share_code
  ON public.shared_files (share_code);

CREATE INDEX IF NOT EXISTS idx_shared_files_expires_at
  ON public.shared_files (expires_at);

-- Atomic download counter increment function
-- Ensures concurrent requests cannot exceed max_downloads or download expired files
CREATE OR REPLACE FUNCTION public.claim_file_download(p_share_code TEXT)
RETURNS SETOF public.shared_files
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  UPDATE public.shared_files
  SET download_count = download_count + 1
  WHERE share_code = p_share_code
    AND expires_at > NOW()
    AND (max_downloads IS NULL OR download_count < max_downloads)
  RETURNING *;
END;
$$;

-- ==============================================================================
-- Row Level Security (RLS) for Supabase
-- ==============================================================================
-- Enable RLS and grant NO anonymous/public policies so that all access MUST go
-- through Next.js Route Handlers using the server-side Service Role key.
ALTER TABLE public.shared_files ENABLE ROW LEVEL SECURITY;

-- Optional: Supabase Storage private bucket setup (uncomment if running in Supabase SQL Editor)
-- INSERT INTO storage.buckets (id, name, public)
-- VALUES ('dropzone-files', 'dropzone-files', false)
-- ON CONFLICT (id) DO NOTHING;
