ALTER TABLE public.carga_substituidos_stage ADD COLUMN IF NOT EXISTS processo_id uuid, ADD COLUMN IF NOT EXISTS qtd_encontrados int, ADD COLUMN IF NOT EXISTS via text;
WITH p AS (SELECT id, regexp_replace(coalesce(numero,''),'\D','','g') d FROM public.processos),
s AS (SELECT linha, regexp_replace(coalesce(numero,''),'\D','','g') d, regexp_replace(coalesce(provisorio,''),'\D','','g') dp FROM public.carga_substituidos_stage),
m1 AS (SELECT s.linha, min(p.id::text)::uuid pid, count(*) n FROM s JOIN p ON p.d=s.d WHERE length(s.d)>=7 GROUP BY s.linha)
UPDATE public.carga_substituidos_stage c SET processo_id=m1.pid, qtd_encontrados=m1.n, via='numero' FROM m1 WHERE m1.linha=c.linha;
WITH p AS (SELECT id, regexp_replace(coalesce(numero,''),'\D','','g') d FROM public.processos),
s AS (SELECT linha, regexp_replace(coalesce(provisorio,''),'\D','','g') dp FROM public.carga_substituidos_stage WHERE processo_id IS NULL),
m2 AS (SELECT s.linha, min(p.id::text)::uuid pid, count(*) n FROM s JOIN p ON p.d=s.dp WHERE length(s.dp)>=7 GROUP BY s.linha)
UPDATE public.carga_substituidos_stage c SET processo_id=m2.pid, qtd_encontrados=m2.n, via='provisorio' FROM m2 WHERE m2.linha=c.linha;