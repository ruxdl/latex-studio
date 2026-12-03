-- =====================================================
-- LaTeX Studio - Supabase Database Schema
-- =====================================================
-- Execute all these queries in your Supabase SQL editor
-- Path: https://supabase.com/dashboard/project/[YOUR_PROJECT_ID]/sql/new

-- =====================================================
-- 1. Create Tables
-- =====================================================

-- Projects table
CREATE TABLE public.projects (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Documents table (stores LaTeX content)
CREATE TABLE public.documents (
  id BIGSERIAL PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  content TEXT DEFAULT '',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(project_id)
);

-- User settings table
CREATE TABLE public.user_settings (
  id BIGSERIAL PRIMARY KEY,
  active_project_id TEXT REFERENCES public.projects(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- 2. Create Indexes (for performance)
-- =====================================================

CREATE INDEX idx_documents_project_id ON public.documents(project_id);
CREATE INDEX idx_projects_updated_at ON public.projects(updated_at DESC);

-- =====================================================
-- 3. Enable RLS (Row Level Security)
-- =====================================================

ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- 4. Create RLS Policies (Anonymous access for now)
-- =====================================================
-- NOTE: These policies allow anonymous access for development
-- In production, replace with proper authentication

-- Projects - Allow anonymous read/write
CREATE POLICY "Allow anonymous read" ON public.projects
  FOR SELECT USING (true);

CREATE POLICY "Allow anonymous insert" ON public.projects
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow anonymous update" ON public.projects
  FOR UPDATE USING (true);

CREATE POLICY "Allow anonymous delete" ON public.projects
  FOR DELETE USING (true);

-- Documents - Allow anonymous read/write
CREATE POLICY "Allow anonymous read" ON public.documents
  FOR SELECT USING (true);

CREATE POLICY "Allow anonymous insert" ON public.documents
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow anonymous update" ON public.documents
  FOR UPDATE USING (true);

CREATE POLICY "Allow anonymous delete" ON public.documents
  FOR DELETE USING (true);

-- User Settings - Allow anonymous read/write
CREATE POLICY "Allow anonymous read" ON public.user_settings
  FOR SELECT USING (true);

CREATE POLICY "Allow anonymous insert" ON public.user_settings
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow anonymous update" ON public.user_settings
  FOR UPDATE USING (true);

CREATE POLICY "Allow anonymous delete" ON public.user_settings
  FOR DELETE USING (true);

-- =====================================================
-- 5. Create Storage Bucket for Images
-- =====================================================
-- This must be done via Supabase Dashboard:
-- 1. Go to Storage
-- 2. Create new bucket named "project-images"
-- 3. Set to PUBLIC
-- 4. Add CORS configuration

-- After creating bucket, set RLS policies:
/*
CREATE POLICY "Allow anonymous read images" ON storage.objects
  FOR SELECT USING (bucket_id = 'project-images');

CREATE POLICY "Allow anonymous upload images" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'project-images');
*/

-- =====================================================
-- 6. Seed Initial Data (Optional)
-- =====================================================
-- Uncomment to create a default project
/*
INSERT INTO public.projects (id, name)
VALUES ('default-001', 'My First Document')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.documents (project_id, content)
VALUES (
  'default-001',
  '\documentclass[12pt,a4paper]{article}
\usepackage[utf8]{inputenc}
\usepackage[french]{babel}
\title{My Document}
\author{Author}
\date{\today}
\begin{document}
\maketitle
\section{Introduction}
Welcome to LaTeX Studio!
\end{document}'
)
ON CONFLICT (project_id) DO NOTHING;

INSERT INTO public.user_settings (id, active_project_id)
VALUES (1, 'default-001')
ON CONFLICT (id) DO UPDATE SET active_project_id = 'default-001';
*/

-- =====================================================
-- 7. Verify Setup
-- =====================================================
-- Run these queries to verify everything is working:

-- Check projects table
-- SELECT * FROM public.projects;

-- Check documents table
-- SELECT project_id, LENGTH(content) as content_length FROM public.documents;

-- Check user settings
-- SELECT * FROM public.user_settings;

-- =====================================================
-- DONE!
-- =====================================================
-- Your Supabase database is now ready.
-- Copy your project URL and anon key from Settings > API
-- Paste them in .env.local (SUPABASE_URL and SUPABASE_KEY)
-- Run: npm install && npm run dev
