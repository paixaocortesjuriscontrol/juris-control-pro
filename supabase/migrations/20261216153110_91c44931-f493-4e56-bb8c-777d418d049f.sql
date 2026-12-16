CREATE TABLE public.jurisprudencia_tribunais_cache (
  tribunal text NOT NULL,
  id_externo text NOT NULL,
  decisao jsonb NOT NULL DEFAULT '{}'::jsonb,
  inteiro_teor_html text,
  link_oficial text,
  buscado_em timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tribunal, id_externo)
);
GRANT SELECT ON public.jurisprudencia_tribunais_cache TO authenticated;
GRANT ALL ON public.jurisprudencia_tribunais_cache TO service_role;
ALTER TABLE public.jurisprudencia_tribunais_cache ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Usuarios conectados leem jurisprudencia de tribunais"
  ON public.jurisprudencia_tribunais_cache FOR SELECT TO authenticated USING (true);

CREATE TABLE public.jurisprudencia_tribunais_consultas_ia (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  tribunal text NOT NULL,
  pergunta text NOT NULL,
  filtros jsonb NOT NULL DEFAULT '{}'::jsonb,
  buscas jsonb NOT NULL DEFAULT '[]'::jsonb,
  resposta jsonb,
  precedentes jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX jurisprudencia_tribunais_ia_user_idx
  ON public.jurisprudencia_tribunais_consultas_ia (user_id, created_at DESC);
GRANT SELECT, INSERT, DELETE ON public.jurisprudencia_tribunais_consultas_ia TO authenticated;
GRANT ALL ON public.jurisprudencia_tribunais_consultas_ia TO service_role;
ALTER TABLE public.jurisprudencia_tribunais_consultas_ia ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Dono le consultas IA de tribunais"
  ON public.jurisprudencia_tribunais_consultas_ia FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);
CREATE POLICY "Dono cria consultas IA de tribunais"
  ON public.jurisprudencia_tribunais_consultas_ia FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Dono apaga consultas IA de tribunais"
  ON public.jurisprudencia_tribunais_consultas_ia FOR DELETE TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE TABLE public.processo_jurisprudencias_tribunais (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  processo_id uuid NOT NULL REFERENCES public.processos(id) ON DELETE CASCADE,
  tribunal text NOT NULL,
  id_externo text NOT NULL,
  decisao jsonb NOT NULL DEFAULT '{}'::jsonb,
  link_oficial text,
  observacao text,
  criado_por uuid NOT NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (processo_id, tribunal, id_externo)
);
CREATE INDEX processo_jurisprudencias_tribunais_processo_idx
  ON public.processo_jurisprudencias_tribunais (processo_id);
CREATE INDEX processo_jurisprudencias_tribunais_usuario_idx
  ON public.processo_jurisprudencias_tribunais (criado_por);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.processo_jurisprudencias_tribunais TO authenticated;
GRANT ALL ON public.processo_jurisprudencias_tribunais TO service_role;
ALTER TABLE public.processo_jurisprudencias_tribunais ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Ver jurisprudencias de tribunais do processo"
  ON public.processo_jurisprudencias_tribunais FOR SELECT TO authenticated
  USING (public.can_access_processo((select auth.uid()), processo_id));
CREATE POLICY "Vincular jurisprudencia de tribunal ao processo"
  ON public.processo_jurisprudencias_tribunais FOR INSERT TO authenticated
  WITH CHECK (criado_por = (select auth.uid()) AND public.can_access_processo((select auth.uid()), processo_id));
CREATE POLICY "Editar jurisprudencia de tribunal do processo"
  ON public.processo_jurisprudencias_tribunais FOR UPDATE TO authenticated
  USING (public.can_access_processo((select auth.uid()), processo_id))
  WITH CHECK (public.can_access_processo((select auth.uid()), processo_id));
CREATE POLICY "Remover jurisprudencia de tribunal do processo"
  ON public.processo_jurisprudencias_tribunais FOR DELETE TO authenticated
  USING (public.can_access_processo((select auth.uid()), processo_id));

CREATE OR REPLACE FUNCTION public.atualizar_timestamp_jurisprudencia_tribunais()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_timestamp_jurisprudencia_tribunais_ia
BEFORE UPDATE ON public.jurisprudencia_tribunais_consultas_ia
FOR EACH ROW EXECUTE FUNCTION public.atualizar_timestamp_jurisprudencia_tribunais();

CREATE TRIGGER trg_timestamp_processo_jurisprudencia_tribunais
BEFORE UPDATE ON public.processo_jurisprudencias_tribunais
FOR EACH ROW EXECUTE FUNCTION public.atualizar_timestamp_jurisprudencia_tribunais();