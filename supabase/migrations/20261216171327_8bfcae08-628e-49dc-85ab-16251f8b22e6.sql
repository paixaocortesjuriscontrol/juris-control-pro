CREATE OR REPLACE FUNCTION public.jurisprudencia_stj_norm(valor text)
RETURNS text
LANGUAGE sql
STABLE
PARALLEL SAFE
SET search_path = public, pg_catalog
AS $$
  SELECT lower(public.unaccent(coalesce(valor, '')));
$$;

CREATE OR REPLACE FUNCTION public.jurisprudencia_stj_tsquery(valor text, modo text)
RETURNS tsquery
LANGUAGE sql
STABLE
PARALLEL SAFE
SET search_path = public, pg_catalog
AS $$
  SELECT CASE
    WHEN nullif(btrim(coalesce(valor, '')), '') IS NULL THEN NULL
    WHEN modo = 'phrase' THEN phraseto_tsquery('simple', public.jurisprudencia_stj_norm(valor))
    WHEN modo = 'any' THEN replace(
      plainto_tsquery('simple', public.jurisprudencia_stj_norm(valor))::text,
      ' & ', ' | '
    )::tsquery
    ELSE plainto_tsquery('simple', public.jurisprudencia_stj_norm(valor))
  END;
$$;

CREATE TABLE public.jurisprudencia_stj_documentos (
  seq_documento bigint PRIMARY KEY,
  data_publicacao date NOT NULL,
  tipo_documento text NOT NULL,
  numero_registro text,
  processo text,
  processo_normalizado text,
  tipo_normalizado text,
  ministro_normalizado text,
  data_recebimento date,
  data_distribuicao date,
  ministro text,
  recurso text,
  teor text,
  descricao_monocratica text,
  assuntos text,
  inteiro_teor text,
  fonte_url text NOT NULL,
  metadados_url text NOT NULL,
  textos_url text,
  importado_em timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  busca tsvector
);
CREATE OR REPLACE FUNCTION public.preencher_jurisprudencia_stj_documento()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_catalog
AS $$
BEGIN
  NEW.processo_normalizado := regexp_replace(
    public.jurisprudencia_stj_norm(coalesce(NEW.processo, '')), '[^a-z0-9]', '', 'g'
  );
  NEW.tipo_normalizado := public.jurisprudencia_stj_norm(NEW.tipo_documento);
  NEW.ministro_normalizado := public.jurisprudencia_stj_norm(NEW.ministro);
  NEW.busca := to_tsvector('simple', public.jurisprudencia_stj_norm(concat_ws(' ',
    NEW.processo, NEW.numero_registro, NEW.ministro, NEW.recurso, NEW.teor,
    NEW.descricao_monocratica, NEW.assuntos, NEW.inteiro_teor
  )));
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_preencher_jurisprudencia_stj_documento
BEFORE INSERT OR UPDATE ON public.jurisprudencia_stj_documentos
FOR EACH ROW EXECUTE FUNCTION public.preencher_jurisprudencia_stj_documento();
CREATE INDEX jurisprudencia_stj_documentos_busca_idx
  ON public.jurisprudencia_stj_documentos USING gin (busca);
CREATE INDEX jurisprudencia_stj_documentos_publicacao_idx
  ON public.jurisprudencia_stj_documentos (data_publicacao DESC, seq_documento DESC);
CREATE INDEX jurisprudencia_stj_documentos_tipo_idx
  ON public.jurisprudencia_stj_documentos (tipo_normalizado);
CREATE INDEX jurisprudencia_stj_documentos_processo_idx
  ON public.jurisprudencia_stj_documentos USING gin (processo_normalizado gin_trgm_ops);
CREATE INDEX jurisprudencia_stj_documentos_registro_idx
  ON public.jurisprudencia_stj_documentos (numero_registro);
CREATE INDEX jurisprudencia_stj_documentos_ministro_idx
  ON public.jurisprudencia_stj_documentos USING gin (ministro_normalizado gin_trgm_ops);
GRANT SELECT ON public.jurisprudencia_stj_documentos TO authenticated;
GRANT ALL ON public.jurisprudencia_stj_documentos TO service_role;
ALTER TABLE public.jurisprudencia_stj_documentos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Usuarios conectados leem acervo STJ"
  ON public.jurisprudencia_stj_documentos FOR SELECT TO authenticated USING (true);

CREATE TABLE public.jurisprudencia_stj_importacoes (
  data_publicacao date PRIMARY KEY,
  status text NOT NULL DEFAULT 'pendente',
  total_metadados integer NOT NULL DEFAULT 0,
  total_textos integer NOT NULL DEFAULT 0,
  total_documentos integer NOT NULL DEFAULT 0,
  hash_metadados text,
  hash_textos text,
  fonte_metadados_url text,
  fonte_textos_url text,
  tentativas integer NOT NULL DEFAULT 0,
  iniciado_em timestamptz,
  concluido_em timestamptz,
  ultimo_erro text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX jurisprudencia_stj_importacoes_status_idx
  ON public.jurisprudencia_stj_importacoes (status, data_publicacao);
GRANT SELECT ON public.jurisprudencia_stj_importacoes TO authenticated;
GRANT ALL ON public.jurisprudencia_stj_importacoes TO service_role;
ALTER TABLE public.jurisprudencia_stj_importacoes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Usuarios conectados acompanham cargas STJ"
  ON public.jurisprudencia_stj_importacoes FOR SELECT TO authenticated USING (true);

CREATE TRIGGER trg_timestamp_jurisprudencia_stj_documentos
BEFORE UPDATE ON public.jurisprudencia_stj_documentos
FOR EACH ROW EXECUTE FUNCTION public.atualizar_timestamp_jurisprudencia_tribunais();

CREATE TRIGGER trg_timestamp_jurisprudencia_stj_importacoes
BEFORE UPDATE ON public.jurisprudencia_stj_importacoes
FOR EACH ROW EXECUTE FUNCTION public.atualizar_timestamp_jurisprudencia_tribunais();

CREATE OR REPLACE FUNCTION public.reivindicar_jurisprudencia_stj_lote(_data date)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
BEGIN
  INSERT INTO public.jurisprudencia_stj_importacoes (data_publicacao)
  VALUES (_data)
  ON CONFLICT (data_publicacao) DO NOTHING;

  UPDATE public.jurisprudencia_stj_importacoes
  SET status = 'processando',
      tentativas = tentativas + 1,
      iniciado_em = now(),
      concluido_em = NULL,
      ultimo_erro = NULL
  WHERE data_publicacao = _data
    AND (
      status <> 'processando'
      OR iniciado_em < now() - interval '30 minutes'
    );
  RETURN FOUND;
END;
$$;
REVOKE ALL ON FUNCTION public.reivindicar_jurisprudencia_stj_lote(date) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.reivindicar_jurisprudencia_stj_lote(date) TO service_role;

CREATE OR REPLACE FUNCTION public.pesquisar_jurisprudencia_stj(
  _termo text DEFAULT NULL,
  _expressao_exata text DEFAULT NULL,
  _qualquer_termo text DEFAULT NULL,
  _sem_termos text DEFAULT NULL,
  _numero_processo text DEFAULT NULL,
  _relator text DEFAULT NULL,
  _base text DEFAULT 'acordaos',
  _publicacao_inicial date DEFAULT NULL,
  _publicacao_final date DEFAULT NULL,
  _ordenacao text DEFAULT 'relevancia',
  _pagina integer DEFAULT 1,
  _tamanho integer DEFAULT 20
)
RETURNS TABLE (
  seq_documento bigint,
  data_publicacao date,
  tipo_documento text,
  numero_registro text,
  processo text,
  data_recebimento date,
  data_distribuicao date,
  ministro text,
  recurso text,
  teor text,
  descricao_monocratica text,
  assuntos text,
  tem_inteiro_teor boolean,
  fonte_url text,
  total bigint
)
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = public, pg_catalog
AS $$
DECLARE
  q_todas tsquery := public.jurisprudencia_stj_tsquery(_termo, 'all');
  q_exata tsquery := public.jurisprudencia_stj_tsquery(_expressao_exata, 'phrase');
  q_qualquer tsquery := public.jurisprudencia_stj_tsquery(_qualquer_termo, 'any');
  q_sem tsquery := public.jurisprudencia_stj_tsquery(_sem_termos, 'any');
  numero_norm text := regexp_replace(
    public.jurisprudencia_stj_norm(coalesce(_numero_processo, '')), '[^a-z0-9]', '', 'g'
  );
  relator_norm text := nullif(btrim(public.jurisprudencia_stj_norm(coalesce(_relator, ''))), '');
  pagina_norm integer := greatest(coalesce(_pagina, 1), 1);
  tamanho_norm integer := least(greatest(coalesce(_tamanho, 20), 1), 50);
BEGIN
  RETURN QUERY
  WITH filtrados AS (
    SELECT
      d.*,
      greatest(
        CASE WHEN q_todas IS NULL THEN 0::real ELSE ts_rank_cd(d.busca, q_todas) END,
        CASE WHEN q_exata IS NULL THEN 0::real ELSE ts_rank_cd(d.busca, q_exata) END,
        CASE WHEN q_qualquer IS NULL THEN 0::real ELSE ts_rank_cd(d.busca, q_qualquer) END
      ) AS relevancia
    FROM public.jurisprudencia_stj_documentos d
    WHERE (q_todas IS NULL OR d.busca @@ q_todas)
      AND (q_exata IS NULL OR d.busca @@ q_exata)
      AND (q_qualquer IS NULL OR d.busca @@ q_qualquer)
      AND (q_sem IS NULL OR NOT d.busca @@ q_sem)
      AND (
        numero_norm = ''
        OR d.processo_normalizado LIKE '%' || numero_norm || '%'
        OR coalesce(d.numero_registro, '') LIKE '%' || numero_norm || '%'
      )
      AND (
        relator_norm IS NULL
        OR d.ministro_normalizado LIKE '%' || relator_norm || '%'
      )
      AND (
        _base IS NULL
        OR (_base = 'acordaos' AND d.tipo_normalizado = 'acordao')
        OR (_base = 'decisoes' AND d.tipo_normalizado = 'decisao')
      )
      AND (_publicacao_inicial IS NULL OR d.data_publicacao >= _publicacao_inicial)
      AND (_publicacao_final IS NULL OR d.data_publicacao <= _publicacao_final)
  )
  SELECT
    f.seq_documento,
    f.data_publicacao,
    f.tipo_documento,
    f.numero_registro,
    f.processo,
    f.data_recebimento,
    f.data_distribuicao,
    f.ministro,
    f.recurso,
    f.teor,
    f.descricao_monocratica,
    f.assuntos,
    (f.inteiro_teor IS NOT NULL AND btrim(f.inteiro_teor) <> '') AS tem_inteiro_teor,
    f.fonte_url,
    count(*) OVER () AS total
  FROM filtrados f
  ORDER BY
    CASE WHEN _ordenacao = 'data_asc' THEN f.data_publicacao END ASC NULLS LAST,
    CASE WHEN _ordenacao = 'data_desc' THEN f.data_publicacao END DESC NULLS LAST,
    CASE WHEN _ordenacao = 'relevancia' THEN f.relevancia END DESC NULLS LAST,
    f.data_publicacao DESC,
    f.seq_documento DESC
  LIMIT tamanho_norm
  OFFSET (pagina_norm - 1) * tamanho_norm;
END;
$$;
REVOKE ALL ON FUNCTION public.pesquisar_jurisprudencia_stj(text,text,text,text,text,text,text,date,date,text,integer,integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.pesquisar_jurisprudencia_stj(text,text,text,text,text,text,text,date,date,text,integer,integer) TO authenticated, service_role;
