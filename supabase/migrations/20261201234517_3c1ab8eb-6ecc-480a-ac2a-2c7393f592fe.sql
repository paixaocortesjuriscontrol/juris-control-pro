ALTER TABLE public.processos ADD COLUMN IF NOT EXISTS substituido_nome text, ADD COLUMN IF NOT EXISTS processo_coletivo_origem text;
CREATE TABLE IF NOT EXISTS public.backup_substituidos_20261201 (processo_id uuid primary key, substituido_nome text, processo_coletivo_origem text, salvo_em timestamptz default now());
GRANT ALL ON public.backup_substituidos_20261201 TO service_role;
ALTER TABLE public.backup_substituidos_20261201 ENABLE ROW LEVEL SECURITY;
CREATE TABLE IF NOT EXISTS public.carga_substituidos_stage (linha int primary key, numero text, provisorio text, coletivo text, nome text, fase text);
GRANT ALL ON public.carga_substituidos_stage TO service_role;
ALTER TABLE public.carga_substituidos_stage ENABLE ROW LEVEL SECURITY;