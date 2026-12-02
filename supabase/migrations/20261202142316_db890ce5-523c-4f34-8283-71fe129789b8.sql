CREATE TABLE public.stage_projuris_civel_novas (id int PRIMARY KEY DEFAULT 1, dados jsonb NOT NULL);
GRANT ALL ON public.stage_projuris_civel_novas TO service_role;
ALTER TABLE public.stage_projuris_civel_novas ENABLE ROW LEVEL SECURITY;