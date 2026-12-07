CREATE TABLE IF NOT EXISTS public.backup_dejt_jomaga_taca_20261207 AS
SELECT id, status, lida FROM public.publicacoes_djen
WHERE monitoramento_id='fca7c981-9cb1-4c5f-9d60-3a0e93eaf876' AND fonte='dejt-pdf' AND status='encontrada'
  AND NOT (conteudo ~* '(^|[^[:alnum:]])taca([^[:alnum:]]|$)');
ALTER TABLE public.backup_dejt_jomaga_taca_20261207 ADD PRIMARY KEY (id);
GRANT ALL ON public.backup_dejt_jomaga_taca_20261207 TO service_role;
ALTER TABLE public.backup_dejt_jomaga_taca_20261207 ENABLE ROW LEVEL SECURITY;