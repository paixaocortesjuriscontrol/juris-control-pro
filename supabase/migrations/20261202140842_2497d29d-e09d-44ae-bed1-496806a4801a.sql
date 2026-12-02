CREATE TABLE public.stage_projuris_civel_0111_1311 (id int PRIMARY KEY DEFAULT 1, dados jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
GRANT ALL ON public.stage_projuris_civel_0111_1311 TO service_role;
ALTER TABLE public.stage_projuris_civel_0111_1311 ENABLE ROW LEVEL SECURITY;