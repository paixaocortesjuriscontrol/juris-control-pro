CREATE INDEX IF NOT EXISTS idx_documentos_created_at ON public.documentos (created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_documentos_processo_id ON public.documentos (processo_id);
CREATE INDEX IF NOT EXISTS idx_documentos_pasta_id ON public.documentos (pasta_id) WHERE pasta_id IS NOT NULL;