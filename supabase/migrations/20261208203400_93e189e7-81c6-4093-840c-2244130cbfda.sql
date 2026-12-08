CREATE TABLE public.jurisprudencia_tst_consultas_ia (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  pergunta text NOT NULL,
  filtros jsonb NOT NULL DEFAULT '{}'::jsonb,
  resposta jsonb,
  precedentes jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX jtci_user_idx ON public.jurisprudencia_tst_consultas_ia (user_id, created_at DESC);
GRANT SELECT, INSERT, DELETE ON public.jurisprudencia_tst_consultas_ia TO authenticated;
GRANT ALL ON public.jurisprudencia_tst_consultas_ia TO service_role;
ALTER TABLE public.jurisprudencia_tst_consultas_ia ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Dono le consultas IA" ON public.jurisprudencia_tst_consultas_ia FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "Dono cria consultas IA" ON public.jurisprudencia_tst_consultas_ia FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Dono apaga consultas IA" ON public.jurisprudencia_tst_consultas_ia FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);