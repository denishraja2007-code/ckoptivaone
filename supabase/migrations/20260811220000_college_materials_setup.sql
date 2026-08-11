-- SQL Migration: Setup profiles, materials, and college-materials storage bucket policies

-- 1. Profiles table with role and department
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT '',
  email TEXT,
  role TEXT NOT NULL DEFAULT 'student',
  department TEXT DEFAULT 'CSE',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Ensure department column exists if profiles already existed
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'profiles' AND column_name = 'department'
  ) THEN
    ALTER TABLE public.profiles ADD COLUMN department TEXT DEFAULT 'CSE';
  END IF;
END $$;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles readable by authenticated" 
  ON public.profiles FOR SELECT TO authenticated USING (true);

CREATE POLICY "own profile insert" 
  ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

CREATE POLICY "own profile update" 
  ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- 2. Materials table
CREATE TABLE IF NOT EXISTS public.materials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  faculty_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  title TEXT DEFAULT '',
  file_name TEXT NOT NULL,
  file_type TEXT NOT NULL CHECK (file_type IN ('ppt','pdf','word')),
  file_path TEXT NOT NULL,
  file_size BIGINT NOT NULL DEFAULT 0,
  department TEXT DEFAULT 'CSE',
  department_id UUID,
  year TEXT DEFAULT 'FIRST YEAR',
  semester INTEGER DEFAULT 1,
  subject_code TEXT DEFAULT '',
  subject_name TEXT DEFAULT '',
  uploaded_by_name TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Ensure title and department columns exist on materials if table existed
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'materials' AND column_name = 'title'
  ) THEN
    ALTER TABLE public.materials ADD COLUMN title TEXT DEFAULT '';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'materials' AND column_name = 'department'
  ) THEN
    ALTER TABLE public.materials ADD COLUMN department TEXT DEFAULT 'CSE';
  END IF;
END $$;

ALTER TABLE public.materials ENABLE ROW LEVEL SECURITY;

-- Students and Faculty can read all materials
CREATE POLICY "materials readable by authenticated" 
  ON public.materials FOR SELECT TO authenticated USING (true);

-- Faculty can insert, update, delete their own materials
CREATE POLICY "faculty insert own materials" 
  ON public.materials FOR INSERT TO authenticated 
  WITH CHECK (auth.uid() = faculty_id);

CREATE POLICY "faculty update own materials" 
  ON public.materials FOR UPDATE TO authenticated 
  USING (auth.uid() = faculty_id) WITH CHECK (auth.uid() = faculty_id);

CREATE POLICY "faculty delete own materials" 
  ON public.materials FOR DELETE TO authenticated 
  USING (auth.uid() = faculty_id);

-- 3. Storage bucket policies for college-materials & materials
INSERT INTO storage.buckets (id, name, public)
VALUES ('college-materials', 'college-materials', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public)
VALUES ('materials', 'materials', true)
ON CONFLICT (id) DO NOTHING;

-- RLS policies for college-materials bucket
CREATE POLICY "college-materials read authenticated" 
  ON storage.objects FOR SELECT TO authenticated 
  USING (bucket_id = 'college-materials' OR bucket_id = 'materials');

CREATE POLICY "college-materials upload own folder" 
  ON storage.objects FOR INSERT TO authenticated 
  WITH CHECK ((bucket_id = 'college-materials' OR bucket_id = 'materials') AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "college-materials update own folder" 
  ON storage.objects FOR UPDATE TO authenticated 
  USING ((bucket_id = 'college-materials' OR bucket_id = 'materials') AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "college-materials delete own folder" 
  ON storage.objects FOR DELETE TO authenticated 
  USING ((bucket_id = 'college-materials' OR bucket_id = 'materials') AND (storage.foldername(name))[1] = auth.uid()::text);
