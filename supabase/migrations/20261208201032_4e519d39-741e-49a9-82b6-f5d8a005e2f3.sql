CREATE TABLE public.jurisprudencia_tst_cache (
  id_tst text PRIMARY KEY,
  numero_formatado text,
  numero_digitos text,
  tipo text,
  orgao_judicante text,
  relator text,
  dta_julgamento date,
  dta_publicacao date,
  ementa text,
  dispositivo text,
  inteiro_teor_html text,
  buscado_em timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.jurisprudencia_tst_cache TO authenticated;
GRANT ALL ON public.jurisprudencia_tst_cache TO service_role;
ALTER TABLE public.jurisprudencia_tst_cache ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Usuarios conectados leem jurisprudencia TST" ON public.jurisprudencia_tst_cache FOR SELECT TO authenticated USING (true);

CREATE TABLE public.processo_jurisprudencias (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  processo_id uuid NOT NULL REFERENCES public.processos(id) ON DELETE CASCADE,
  id_tst text NOT NULL,
  numero_formatado text,
  orgao_judicante text,
  relator text,
  dta_julgamento date,
  dta_publicacao date,
  ementa text,
  observacao text,
  criado_por uuid NOT NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (processo_id, id_tst)
);
CREATE INDEX processo_jurisprudencias_processo_idx ON public.processo_jurisprudencias(processo_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.processo_jurisprudencias TO authenticated;
GRANT ALL ON public.processo_jurisprudencias TO service_role;
ALTER TABLE public.processo_jurisprudencias ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Ver jurisprudencias do processo" ON public.processo_jurisprudencias FOR SELECT TO authenticated
  USING (public.can_access_processo((select auth.uid()), processo_id));
CREATE POLICY "Vincular jurisprudencia ao processo" ON public.processo_jurisprudencias FOR INSERT TO authenticated
  WITH CHECK (criado_por = (select auth.uid()) AND public.can_access_processo((select auth.uid()), processo_id));
CREATE POLICY "Editar jurisprudencia do processo" ON public.processo_jurisprudencias FOR UPDATE TO authenticated
  USING (public.can_access_processo((select auth.uid()), processo_id))
  WITH CHECK (public.can_access_processo((select auth.uid()), processo_id));
CREATE POLICY "Remover jurisprudencia do processo" ON public.processo_jurisprudencias FOR DELETE TO authenticated
  USING (public.can_access_processo((select auth.uid()), processo_id));