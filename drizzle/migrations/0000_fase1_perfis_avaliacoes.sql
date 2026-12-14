CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  height_cm numeric(5,1),
  goal text,
  body_consent_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own profile select" ON public.profiles FOR SELECT TO authenticated USING (id = (select auth.uid()));
CREATE POLICY "own profile insert" ON public.profiles FOR INSERT TO authenticated WITH CHECK (id = (select auth.uid()));
CREATE POLICY "own profile update" ON public.profiles FOR UPDATE TO authenticated USING (id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name) VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name'))
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE TABLE public.body_assessments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  assessed_on date NOT NULL DEFAULT current_date,
  weight_kg numeric(5,1),
  body_fat_pct numeric(4,1),
  body_fat_method text,
  muscle_mass_kg numeric(5,1),
  waist_cm numeric(5,1),
  hip_cm numeric(5,1),
  chest_cm numeric(5,1),
  arm_cm numeric(5,1),
  thigh_cm numeric(5,1),
  notes text,
  photo_front text,
  photo_side text,
  photo_back text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX body_assessments_user_date_idx ON public.body_assessments (user_id, assessed_on desc);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.body_assessments TO authenticated;
GRANT ALL ON public.body_assessments TO service_role;
ALTER TABLE public.body_assessments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own select" ON public.body_assessments FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "own insert" ON public.body_assessments FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "own update" ON public.body_assessments FOR UPDATE TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "own delete" ON public.body_assessments FOR DELETE TO authenticated USING (user_id = (select auth.uid()));