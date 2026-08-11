
CREATE TYPE public.app_role AS ENUM ('admin','faculty','student');

CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT '',
  email TEXT,
  role TEXT NOT NULL DEFAULT 'faculty',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "profiles readable by authenticated" ON public.profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "own profile insert" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
CREATE POLICY "own profile update" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own roles readable" ON public.user_roles FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, name, email, role)
  VALUES (NEW.id,
          COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email,'@',1)),
          NEW.email,
          COALESCE(NEW.raw_user_meta_data->>'role','faculty'))
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'role','faculty')::public.app_role)
  ON CONFLICT DO NOTHING;
  RETURN NEW;
END; $$;

CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE TABLE public.departments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.departments TO authenticated, anon;
GRANT ALL ON public.departments TO service_role;
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "departments public read" ON public.departments FOR SELECT TO authenticated, anon USING (true);

CREATE TABLE public.subjects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  department_id UUID NOT NULL REFERENCES public.departments(id) ON DELETE CASCADE,
  year TEXT NOT NULL,
  semester INTEGER NOT NULL CHECK (semester BETWEEN 1 AND 8),
  subject_code TEXT NOT NULL,
  subject_name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (department_id, year, semester, subject_code)
);
GRANT SELECT ON public.subjects TO authenticated, anon;
GRANT ALL ON public.subjects TO service_role;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
CREATE POLICY "subjects public read" ON public.subjects FOR SELECT TO authenticated, anon USING (true);

CREATE TABLE public.materials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  faculty_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  department_id UUID NOT NULL REFERENCES public.departments(id) ON DELETE CASCADE,
  year TEXT NOT NULL,
  semester INTEGER NOT NULL,
  subject_id UUID REFERENCES public.subjects(id) ON DELETE CASCADE,
  subject_code TEXT NOT NULL,
  subject_name TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_type TEXT NOT NULL CHECK (file_type IN ('ppt','pdf','word')),
  file_path TEXT NOT NULL,
  file_size BIGINT NOT NULL DEFAULT 0,
  uploaded_by_name TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.materials TO authenticated;
GRANT ALL ON public.materials TO service_role;
ALTER TABLE public.materials ENABLE ROW LEVEL SECURITY;
CREATE POLICY "materials readable by authenticated" ON public.materials FOR SELECT TO authenticated USING (true);
CREATE POLICY "faculty insert own materials" ON public.materials FOR INSERT TO authenticated WITH CHECK (auth.uid() = faculty_id);
CREATE POLICY "faculty update own materials" ON public.materials FOR UPDATE TO authenticated USING (auth.uid() = faculty_id) WITH CHECK (auth.uid() = faculty_id);
CREATE POLICY "faculty delete own materials" ON public.materials FOR DELETE TO authenticated USING (auth.uid() = faculty_id);

CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own notifications" ON public.notifications FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TABLE public.chat_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'chatbot',
  subject_context JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, DELETE ON public.chat_history TO authenticated;
GRANT ALL ON public.chat_history TO service_role;
ALTER TABLE public.chat_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own chat history" ON public.chat_history FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;
CREATE TRIGGER materials_touch BEFORE UPDATE ON public.materials
FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

INSERT INTO public.departments (name) VALUES
('CSE'),('IT'),('ECE'),('EEE'),('MECH'),('AIDS'),('CIVIL'),('ROBOTICS'),('OTHERS');

INSERT INTO public.subjects (department_id, year, semester, subject_code, subject_name)
SELECT d.id, s.year, s.sem, s.code, s.sname
FROM public.departments d
JOIN (VALUES
 ('CSE','FIRST YEAR',1,'CS101','Programming in C'),
 ('CSE','FIRST YEAR',1,'CS102','Engineering Mathematics I'),
 ('CSE','FIRST YEAR',2,'CS201','Data Structures'),
 ('CSE','FIRST YEAR',2,'CS202','Digital Principles'),
 ('CSE','SECOND YEAR',3,'CS301','Object Oriented Programming'),
 ('CSE','SECOND YEAR',4,'CS401','Database Management Systems'),
 ('CSE','PRE FINAL YEAR',5,'CS501','Computer Networks'),
 ('CSE','PRE FINAL YEAR',6,'CS601','Compiler Design'),
 ('CSE','FINAL YEAR',7,'CS701','Cloud Computing'),
 ('CSE','FINAL YEAR',8,'CS801','Project Work'),
 ('IT','FIRST YEAR',1,'IT101','Problem Solving and Python'),
 ('IT','SECOND YEAR',3,'IT301','Web Technologies'),
 ('IT','PRE FINAL YEAR',5,'IT501','Information Security'),
 ('IT','FINAL YEAR',7,'IT701','Big Data Analytics'),
 ('ECE','FIRST YEAR',1,'EC101','Basic Electronics'),
 ('ECE','SECOND YEAR',3,'EC301','Signals and Systems'),
 ('ECE','PRE FINAL YEAR',5,'EC501','Digital Signal Processing'),
 ('ECE','FINAL YEAR',7,'EC701','Wireless Communication'),
 ('EEE','FIRST YEAR',1,'EE101','Electric Circuits'),
 ('EEE','SECOND YEAR',3,'EE301','Electrical Machines I'),
 ('MECH','FIRST YEAR',1,'ME101','Engineering Graphics'),
 ('MECH','SECOND YEAR',3,'ME301','Thermodynamics'),
 ('AIDS','SECOND YEAR',3,'AD301','Machine Learning Foundations'),
 ('AIDS','PRE FINAL YEAR',5,'AD501','Deep Learning'),
 ('CIVIL','FIRST YEAR',1,'CE101','Engineering Mechanics'),
 ('CIVIL','SECOND YEAR',3,'CE301','Structural Analysis'),
 ('ROBOTICS','SECOND YEAR',3,'RB301','Robot Kinematics'),
 ('OTHERS','FIRST YEAR',1,'GE101','Technical English')
) AS s(dept, year, sem, code, sname) ON s.dept = d.name;
