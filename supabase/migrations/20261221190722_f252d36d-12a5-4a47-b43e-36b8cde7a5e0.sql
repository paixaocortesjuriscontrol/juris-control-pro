CREATE INDEX IF NOT EXISTS idx_processos_dossie_tst_trgm ON public.processos USING gin (dossie_tst gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_processos_pasta_cliente_trgm ON public.processos USING gin (pasta_cliente gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_processos_pasta_fisica_trgm ON public.processos USING gin (pasta_fisica gin_trgm_ops);
ANALYZE public.processos;