ALTER TABLE public.profiles ADD COLUMN sex text CHECK (sex IN ('male','female')), ADD COLUMN birth_date date;

CREATE TABLE public.body_fat_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  recorded_by uuid DEFAULT auth.uid(),
  assessed_on date NOT NULL DEFAULT current_date,
  kind text NOT NULL CHECK (kind IN ('formula','bioimpedance','visual')),
  method text NOT NULL,
  sex text,
  age_years int,
  weight_kg numeric(5,1),
  height_cm numeric(5,1),
  neck_cm numeric(5,1),
  waist_cm numeric(5,1),
  hip_cm numeric(5,1),
  body_fat_pct numeric(4,1),
  fat_mass_kg numeric(5,1),
  lean_mass_kg numeric(5,1),
  device text,
  reliability text,
  ai_analysis text,
  photo_front text,
  photo_side text,
  photo_back text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (kind = 'visual' OR body_fat_pct IS NOT NULL),
  CHECK (kind <> 'visual' OR body_fat_pct IS NULL)
);
CREATE INDEX body_fat_records_user_date_idx ON public.body_fat_records (user_id, assessed_on, created_at);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.body_fat_records TO authenticated;
GRANT ALL ON public.body_fat_records TO service_role;
ALTER TABLE public.body_fat_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own bf select" ON public.body_fat_records FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "own bf insert" ON public.body_fat_records FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()) AND recorded_by = (select auth.uid()));
CREATE POLICY "own bf update" ON public.body_fat_records FOR UPDATE TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "own bf delete" ON public.body_fat_records FOR DELETE TO authenticated USING (user_id = (select auth.uid()));