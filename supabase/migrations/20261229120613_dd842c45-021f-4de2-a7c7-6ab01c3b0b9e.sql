-- ===== Tabelas =====
CREATE TABLE public.comparacoes_kurier_teste (
  data date PRIMARY KEY,
  totais jsonb NOT NULL DEFAULT '{}'::jsonb,
  por_termo jsonb NOT NULL DEFAULT '[]'::jsonb,
  por_tribunal jsonb NOT NULL DEFAULT '[]'::jsonb,
  outro_termo jsonb NOT NULL DEFAULT '[]'::jsonb,
  sem_base jsonb NOT NULL DEFAULT '[]'::jsonb,
  origem text NOT NULL DEFAULT 'automatico',
  atualizado_em timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.comparacoes_kurier_teste TO authenticated;
GRANT ALL ON public.comparacoes_kurier_teste TO service_role;
ALTER TABLE public.comparacoes_kurier_teste ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins leem comparacoes kurier teste" ON public.comparacoes_kurier_teste
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role));

CREATE TABLE public.comparacoes_kurier_teste_itens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  data date NOT NULL REFERENCES public.comparacoes_kurier_teste(data) ON DELETE CASCADE,
  lado text NOT NULL,
  chave text NOT NULL,
  termo text,
  tribunal text,
  processo text,
  id_djen text,
  id_kurier text,
  id_djen_candidato text,
  categoria text NOT NULL,
  motivo text,
  acao_sugerida text,
  logins text,
  entregue_em text,
  onde_termo text,
  trecho text,
  tipo_publicacao text,
  termo_relacionado text,
  conferencia_manual text,
  observacao text,
  conferido_por uuid,
  conferido_em timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz NOT NULL DEFAULT now(),
  UNIQUE (data, lado, chave)
);
CREATE INDEX comparacoes_kurier_teste_itens_cat_idx ON public.comparacoes_kurier_teste_itens (data, lado, categoria);
GRANT SELECT ON public.comparacoes_kurier_teste_itens TO authenticated;
GRANT UPDATE (conferencia_manual, observacao, conferido_por, conferido_em) ON public.comparacoes_kurier_teste_itens TO authenticated;
GRANT ALL ON public.comparacoes_kurier_teste_itens TO service_role;
ALTER TABLE public.comparacoes_kurier_teste_itens ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins leem itens da comparacao kurier teste" ON public.comparacoes_kurier_teste_itens
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins registram conferencia manual" ON public.comparacoes_kurier_teste_itens
  FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE TABLE public.comparacao_kurier_teste_config (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  dias_para_liberar integer NOT NULL DEFAULT 10,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid
);
GRANT SELECT ON public.comparacao_kurier_teste_config TO authenticated;
GRANT UPDATE (dias_para_liberar, updated_at, updated_by) ON public.comparacao_kurier_teste_config TO authenticated;
GRANT ALL ON public.comparacao_kurier_teste_config TO service_role;
ALTER TABLE public.comparacao_kurier_teste_config ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins leem config da comparacao kurier teste" ON public.comparacao_kurier_teste_config
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins ajustam config da comparacao kurier teste" ON public.comparacao_kurier_teste_config
  FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role) AND dias_para_liberar BETWEEN 1 AND 60);
INSERT INTO public.comparacao_kurier_teste_config (id, dias_para_liberar) VALUES (true, 10);

CREATE TABLE public.comparacao_kurier_teste_extrato (
  raw_id uuid PRIMARY KEY REFERENCES public.kurier_publicacoes_raw(id) ON DELETE CASCADE,
  id_kurier text,
  login_usado text,
  termo text,
  term_norm text,
  dia date,
  processo text,
  diario text,
  dj_texto text,
  recebida_em timestamptz NOT NULL
);
CREATE INDEX comparacao_kurier_teste_extrato_recebida_idx ON public.comparacao_kurier_teste_extrato (recebida_em);
GRANT ALL ON public.comparacao_kurier_teste_extrato TO service_role;
ALTER TABLE public.comparacao_kurier_teste_extrato ENABLE ROW LEVEL SECURITY;

-- ===== Funções auxiliares =====
CREATE OR REPLACE FUNCTION public._ckt_norm(t text) RETURNS text
LANGUAGE sql IMMUTABLE PARALLEL SAFE SET search_path = public AS $$
  SELECT regexp_replace(translate(upper(coalesce(t,'')),'ÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇ','AAAAAEEEEIIIIOOOOOUUUUC'),'[^A-Z0-9]','','g')
$$;
CREATE OR REPLACE FUNCTION public._ckt_trib(t text) RETURNS text
LANGUAGE sql IMMUTABLE PARALLEL SAFE SET search_path = public AS $$
  SELECT regexp_replace(replace(upper(coalesce(t,'')),'_DJEN',''),'[ _-]','','g')
$$;
REVOKE ALL ON FUNCTION public._ckt_norm(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public._ckt_trib(text) FROM PUBLIC, anon, authenticated;

-- ===== Rotina de comparação =====
CREATE OR REPLACE FUNCTION public.gerar_comparacao_kurier_teste(p_de date, p_ate date, p_origem text DEFAULT 'automatico')
RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $fn$
DECLARE
  v_coord constant uuid := 'c0bfa925-6322-4fe0-abfe-2be1daa3235c';
  v_ini timestamptz;
  v_fim timestamptz;
  v_raw_ini timestamptz;
  v_raw_fim timestamptz;
  v_dias integer;
BEGIN
  IF p_de IS NULL OR p_ate IS NULL OR p_ate < p_de OR p_ate - p_de > 45 THEN
    RAISE EXCEPTION 'Período inválido: informe até 45 dias.';
  END IF;
  PERFORM pg_advisory_xact_lock(7426001);

  v_ini := (p_de - 7)::timestamp AT TIME ZONE 'America/Sao_Paulo';
  v_fim := (p_ate + 8)::timestamp AT TIME ZONE 'America/Sao_Paulo';
  v_raw_ini := (p_de - 7)::timestamp AT TIME ZONE 'America/Sao_Paulo';
  v_raw_fim := (p_ate + 13)::timestamp AT TIME ZONE 'America/Sao_Paulo';

  DROP TABLE IF EXISTS pg_temp._ckt_m, pg_temp._ckt_mt, pg_temp._ckt_mv, pg_temp._ckt_raw, pg_temp._ckt_k, pg_temp._ckt_t,
    pg_temp._ckt_tdj, pg_temp._ckt_tproc, pg_temp._ckt_kx, pg_temp._ckt_kd, pg_temp._ckt_kf, pg_temp._ckt_kdj,
    pg_temp._ckt_kproc, pg_temp._ckt_itens, pg_temp._ckt_stats;

  -- Termos da Coordenação Teste
  CREATE TEMP TABLE _ckt_m ON COMMIT DROP AS
  SELECT m.id, m.termo_busca, (coalesce(m.ativo,false) AND NOT coalesce(m.arquivado,false)) AS ativo,
         public._ckt_norm(m.termo_busca) AS term,
         ARRAY(SELECT DISTINCT public._ckt_norm(v) FROM unnest(array_append(coalesce(m.termos_or,'{}'::text[]), m.termo_busca)) v
               WHERE public._ckt_norm(v) <> '') AS variantes
  FROM public.monitoramentos_djen m
  WHERE m.coordenacao_id = v_coord;

  CREATE TEMP TABLE _ckt_mt ON COMMIT DROP AS
  SELECT DISTINCT ON (term) term, termo_busca, ativo, variantes
  FROM _ckt_m WHERE term <> '' ORDER BY term, ativo DESC, termo_busca;

  CREATE TEMP TABLE _ckt_mv ON COMMIT DROP AS
  SELECT DISTINCT ON (v) v AS variante, mt.term
  FROM _ckt_mt mt, unnest(mt.variantes) v
  ORDER BY v, mt.ativo DESC, (v = mt.term) DESC;

  -- Extrato das publicações do Kurier (lido uma única vez por publicação)
  INSERT INTO public.comparacao_kurier_teste_extrato (raw_id, id_kurier, login_usado, termo, term_norm, dia, processo, diario, dj_texto, recebida_em)
  SELECT r.id, r.id_kurier, r.login_usado, r.payload->>'TermoPesquisa', public._ckt_norm(r.payload->>'TermoPesquisa'),
         CASE WHEN r.payload->>'DataDisponibilizacao' ~ '^(0[1-9]|[12]\d|3[01])/(0[1-9]|1[0-2])/\d{4}'
              THEN to_date(left(r.payload->>'DataDisponibilizacao',10),'DD/MM/YYYY') END,
         r.payload->>'Processo', upper(btrim(coalesce(r.payload->>'Diario',''))),
         substring(r.payload->>'Texto' from '(?i)ID\s*COMUNICA[ÇC][AÃ]O\s*[:\-]?\s*(\d{6,})'),
         r.recebida_em
  FROM public.kurier_publicacoes_raw r
  WHERE r.recebida_em >= v_raw_ini AND r.recebida_em < v_raw_fim
    AND NOT EXISTS (SELECT 1 FROM public.comparacao_kurier_teste_extrato e WHERE e.raw_id = r.id)
  ON CONFLICT (raw_id) DO NOTHING;

  CREATE TEMP TABLE _ckt_raw ON COMMIT DROP AS
  SELECT e.raw_id AS rid, e.id_kurier AS kid, e.login_usado, e.term_norm AS term_k, e.termo AS termo_k, e.dia, e.processo, e.diario,
         coalesce(e.dj_texto, p.id_djen) AS dj, c.nome AS coord_nome
  FROM public.comparacao_kurier_teste_extrato e
  JOIN public.kurier_publicacoes_raw r ON r.id = e.raw_id
  LEFT JOIN public.publicacoes_djen p ON p.id = r.publicacao_djen_id
  LEFT JOIN public.coordenacoes c ON c.id = p.coordenacao_id
  WHERE e.recebida_em >= v_raw_ini AND e.recebida_em < v_raw_fim AND e.dia IS NOT NULL;

  -- Unidade Kurier: termo × ID Kurier
  CREATE TEMP TABLE _ckt_k ON COMMIT DROP AS
  SELECT mv.term, r.kid, min(r.rid::text)::uuid AS rid, min(r.dia) AS dia, min(r.processo) AS processo, min(r.diario) AS diario,
         max(r.dj) AS dj, string_agg(DISTINCT r.login_usado, ', ') AS logins, string_agg(DISTINCT r.coord_nome, '; ') AS entregue_em
  FROM _ckt_raw r JOIN _ckt_mv mv ON mv.variante = r.term_k
  WHERE r.kid IS NOT NULL
  GROUP BY 1, 2
  HAVING min(r.dia) BETWEEN p_de AND p_ate;

  -- Publicações da Coordenação Teste
  CREATE TEMP TABLE _ckt_t ON COMMIT DROP AS
  SELECT p.id, m.term, coalesce(m.termo_busca, '(termo não identificado)') AS termo,
         (p.data_disponibilizacao AT TIME ZONE 'America/Sao_Paulo')::date AS dia,
         regexp_replace(coalesce(p.processo_numero,''),'\D','','g') AS proc, p.processo_numero,
         public._ckt_trib(p.tribunal) AS trib, p.tribunal, p.id_djen AS dj,
         coalesce(p.tipo_comunicacao, p.tipo_publicacao) AS tipo
  FROM public.publicacoes_djen p
  LEFT JOIN _ckt_m m ON m.id = p.monitoramento_id
  WHERE p.coordenacao_id = v_coord AND p.data_disponibilizacao >= v_ini AND p.data_disponibilizacao < v_fim;

  CREATE TEMP TABLE _ckt_tdj ON COMMIT DROP AS
  SELECT dj, array_agg(DISTINCT term) AS terms, min(termo) AS termo_teste FROM _ckt_t WHERE dj IS NOT NULL GROUP BY dj;

  CREATE TEMP TABLE _ckt_tproc ON COMMIT DROP AS
  SELECT proc, trib, array_agg(DISTINCT dia) AS dias, min(dj) AS dj FROM _ckt_t WHERE proc <> '' GROUP BY 1, 2;

  -- Classificação inicial
  CREATE TEMP TABLE _ckt_kx ON COMMIT DROP AS
  SELECT k.term, k.kid, k.rid, k.dia, k.processo, regexp_replace(coalesce(k.processo,''),'\D','','g') AS proc, k.diario, k.dj,
         k.logins, k.entregue_em, mt.termo_busca AS termo, mt.ativo, mt.variantes, tdj.termo_teste, tp.dj AS dj_candidato,
         CASE WHEN NOT mt.ativo THEN 'sem_base'
              WHEN tdj.dj IS NOT NULL AND k.term = ANY(tdj.terms) THEN 'id'
              WHEN tdj.dj IS NOT NULL THEN 'id_outro'
              WHEN tp.proc IS NOT NULL AND EXISTS (SELECT 1 FROM unnest(tp.dias) d WHERE abs(d - k.dia) <= 1) THEN 'aprox'
              WHEN k.diario NOT LIKE '%\_DJEN' THEN 'fora_djen'
              ELSE 'sem' END AS st
  FROM _ckt_k k
  JOIN _ckt_mt mt ON mt.term = k.term
  LEFT JOIN _ckt_tdj tdj ON tdj.dj = k.dj
  LEFT JOIN _ckt_tproc tp ON tp.proc = regexp_replace(coalesce(k.processo,''),'\D','','g')
                         AND tp.trib = public._ckt_trib(k.diario);

  -- Texto só das diferenças
  CREATE TEMP TABLE _ckt_kd ON COMMIT DROP AS
  SELECT x.term, x.kid, public._ckt_norm(r.payload->>'Texto') AS ktx,
         public._ckt_norm(coalesce(p.advogados_json::text,'')||' '||coalesce(p.partes_json::text,'')||' '||coalesce(p.polo_ativo,'')||' '||coalesce(p.polo_passivo,'')) AS kap,
         left(btrim(regexp_replace(coalesce(r.payload->>'Texto',''),'\s+',' ','g')), 400) AS trecho
  FROM _ckt_kx x
  JOIN public.kurier_publicacoes_raw r ON r.id = x.rid
  LEFT JOIN public.publicacoes_djen p ON p.id = r.publicacao_djen_id
  WHERE x.st IN ('aprox','sem','fora_djen');

  CREATE TEMP TABLE _ckt_kf ON COMMIT DROP AS
  SELECT x.*, d.trecho,
    CASE x.st
      WHEN 'aprox' THEN CASE WHEN length(d.ktx) >= 60 AND EXISTS (
            SELECT 1 FROM _ckt_t t JOIN public.publicacoes_djen p ON p.id = t.id
            WHERE t.proc = x.proc AND abs(t.dia - x.dia) <= 1
              AND position(substr(d.ktx, greatest(1, length(d.ktx)/3), 160) IN public._ckt_norm(p.conteudo)) > 0)
          THEN 'aproximado_confirmado' ELSE 'aproximado_nao_confirmado' END
      WHEN 'sem' THEN CASE WHEN coalesce(v.no_texto,false) OR coalesce(v.no_cadastro,false) THEN 'nao_capturada' ELSE 'termo_nao_consta' END
      ELSE x.st END AS cat,
    CASE WHEN x.st = 'sem' AND coalesce(v.no_texto,false) THEN 'No texto'
         WHEN x.st = 'sem' AND coalesce(v.no_cadastro,false) THEN 'Só em advogados ou partes' END AS onde_termo
  FROM _ckt_kx x
  LEFT JOIN _ckt_kd d ON d.term = x.term AND d.kid = x.kid
  LEFT JOIN LATERAL (
    SELECT bool_or(position(vv IN d.ktx) > 0) AS no_texto, bool_or(position(vv IN d.kap) > 0) AS no_cadastro
    FROM unnest(x.variantes) vv) v ON x.st = 'sem';

  -- Tudo o que o Kurier entregou no período (qualquer termo ou login)
  CREATE TEMP TABLE _ckt_kdj ON COMMIT DROP AS
  SELECT DISTINCT dj FROM _ckt_raw WHERE dj IS NOT NULL;

  CREATE TEMP TABLE _ckt_kproc ON COMMIT DROP AS
  SELECT regexp_replace(coalesce(processo,''),'\D','','g') AS proc, min(termo_k) AS termo_k
  FROM _ckt_raw WHERE regexp_replace(coalesce(processo,''),'\D','','g') <> '' GROUP BY 1;

  -- Diferenças linha a linha
  CREATE TEMP TABLE _ckt_itens ON COMMIT DROP AS
  SELECT f.dia AS data, 'kurier'::text AS lado, f.term || '|' || f.kid AS chave, f.termo, f.diario AS tribunal, f.processo,
         f.dj AS id_djen, f.kid AS id_kurier, CASE WHEN f.st = 'aprox' THEN f.dj_candidato END AS id_djen_candidato,
         f.cat AS categoria,
         CASE f.cat
           WHEN 'aproximado_confirmado' THEN 'Mesmo processo, tribunal e data (até 1 dia de diferença) na Teste, com outro ID do DJEN; o texto do Kurier consta da publicação capturada.'
           WHEN 'aproximado_nao_confirmado' THEN 'Mesmo processo, tribunal e data (até 1 dia de diferença) na Teste, mas o texto não confere com o da publicação capturada.'
           WHEN 'fora_djen' THEN 'Diário estadual ou caderno fora do DJEN, que a Teste não consulta.'
           WHEN 'termo_nao_consta' THEN 'O termo não aparece no texto nem nos advogados e partes; o Kurier entrega pelo cadastro do processo.'
           ELSE 'O termo consta da publicação (' || lower(coalesce(f.onde_termo,'texto')) || ') e a Teste não a capturou.' END AS motivo,
         CASE f.cat
           WHEN 'aproximado_confirmado' THEN 'Nenhuma: é a mesma publicação.'
           WHEN 'aproximado_nao_confirmado' THEN 'Conferir as duas publicações; pode ser outra intimação do mesmo processo.'
           WHEN 'fora_djen' THEN 'Depende do Kurier ou de outra fonte para esse diário.'
           WHEN 'termo_nao_consta' THEN 'Só uma busca pelo número do processo alcança.'
           ELSE 'Repetir a busca do dia; se persistir, conferir no DJEN pelo número do processo.' END AS acao_sugerida,
         f.logins, f.entregue_em, f.onde_termo, f.trecho, NULL::text AS tipo_publicacao, NULL::text AS termo_relacionado
  FROM _ckt_kf f
  WHERE f.cat IN ('aproximado_confirmado','aproximado_nao_confirmado','fora_djen','termo_nao_consta','nao_capturada')
  UNION ALL
  SELECT t.dia, 'teste', t.id::text, t.termo, t.tribunal, t.processo_numero, t.dj, NULL, NULL,
         CASE WHEN kp.proc IS NOT NULL THEN 'teste_mesmo_processo' ELSE 'teste_exclusiva' END,
         CASE WHEN kp.proc IS NOT NULL THEN 'O Kurier entregou o mesmo processo, sem o mesmo ID do DJEN.'
              ELSE 'Nenhum registro do Kurier para este processo no período.' END,
         CASE WHEN kp.proc IS NOT NULL THEN 'Provável mesma publicação; nenhuma ação.'
              ELSE 'Conferir a relevância: a Teste achou e o Kurier não trouxe.' END,
         NULL, NULL, NULL, NULL, t.tipo, kp.termo_k
  FROM _ckt_t t
  LEFT JOIN _ckt_kproc kp ON kp.proc = t.proc AND t.proc <> ''
  WHERE t.dia BETWEEN p_de AND p_ate
    AND (t.dj IS NULL OR NOT EXISTS (SELECT 1 FROM _ckt_kdj kd WHERE kd.dj = t.dj));

  -- Totais por dia, termo e tribunal
  CREATE TEMP TABLE _ckt_stats ON COMMIT DROP AS
  WITH base AS (
    SELECT f.dia, f.termo, CASE WHEN f.diario LIKE '%\_DJEN' THEN public._ckt_trib(f.diario) ELSE f.diario END AS trib,
           1 AS kurier, (f.cat = 'id')::int AS id, (f.cat = 'id_outro')::int AS id_outro,
           (f.cat = 'aproximado_confirmado')::int AS aprox_conf, (f.cat = 'aproximado_nao_confirmado')::int AS aprox_nao,
           (f.cat = 'fora_djen')::int AS fora, (f.cat = 'termo_nao_consta')::int AS nao_consta, (f.cat = 'nao_capturada')::int AS nao_capturada,
           0 AS teste, 0 AS teste_sem_kurier, 0 AS teste_mesmo_processo
    FROM _ckt_kf f WHERE f.ativo
    UNION ALL
    SELECT t.dia, t.termo, t.trib, 0, 0, 0, 0, 0, 0, 0, 0, 1, (i.chave IS NOT NULL)::int,
           (coalesce(i.categoria,'') = 'teste_mesmo_processo')::int
    FROM _ckt_t t LEFT JOIN _ckt_itens i ON i.lado = 'teste' AND i.chave = t.id::text
    WHERE t.dia BETWEEN p_de AND p_ate)
  SELECT dia, 'total'::text AS dim, ''::text AS chave, sum(kurier) kurier, sum(id) id, sum(id_outro) id_outro, sum(aprox_conf) aprox_conf,
         sum(aprox_nao) aprox_nao, sum(fora) fora, sum(nao_consta) nao_consta, sum(nao_capturada) nao_capturada, sum(teste) teste,
         sum(teste_sem_kurier) teste_sem_kurier, sum(teste_mesmo_processo) teste_mesmo_processo
  FROM base GROUP BY dia
  UNION ALL
  SELECT dia, 'termo', termo, sum(kurier), sum(id), sum(id_outro), sum(aprox_conf), sum(aprox_nao), sum(fora), sum(nao_consta),
         sum(nao_capturada), sum(teste), sum(teste_sem_kurier), sum(teste_mesmo_processo)
  FROM base GROUP BY dia, termo
  UNION ALL
  SELECT dia, 'tribunal', coalesce(nullif(trib,''),'(sem tribunal)'), sum(kurier), sum(id), sum(id_outro), sum(aprox_conf), sum(aprox_nao), sum(fora),
         sum(nao_consta), sum(nao_capturada), sum(teste), sum(teste_sem_kurier), sum(teste_mesmo_processo)
  FROM base GROUP BY dia, coalesce(nullif(trib,''),'(sem tribunal)');

  INSERT INTO public.comparacoes_kurier_teste AS c (data, totais, por_termo, por_tribunal, outro_termo, sem_base, origem, atualizado_em)
  SELECT d.dia,
    coalesce((SELECT to_jsonb(s) - 'dia' - 'dim' - 'chave' FROM _ckt_stats s WHERE s.dia = d.dia AND s.dim = 'total'), '{}'::jsonb),
    coalesce((SELECT jsonb_agg((to_jsonb(s) - 'dia' - 'dim' - 'chave') || jsonb_build_object('termo', s.chave) ORDER BY s.chave)
              FROM _ckt_stats s WHERE s.dia = d.dia AND s.dim = 'termo'), '[]'::jsonb),
    coalesce((SELECT jsonb_agg((to_jsonb(s) - 'dia' - 'dim' - 'chave') || jsonb_build_object('tribunal', s.chave) ORDER BY s.chave)
              FROM _ckt_stats s WHERE s.dia = d.dia AND s.dim = 'tribunal'), '[]'::jsonb),
    coalesce((SELECT jsonb_agg(jsonb_build_object('termo_kurier', o.termo, 'termo_teste', o.termo_teste, 'registros', o.n) ORDER BY o.n DESC, o.termo)
              FROM (SELECT termo, coalesce(termo_teste,'—') AS termo_teste, count(*) AS n FROM _ckt_kf
                    WHERE cat = 'id_outro' AND dia = d.dia GROUP BY 1, 2) o), '[]'::jsonb),
    coalesce((SELECT jsonb_agg(jsonb_build_object('termo', o.termo, 'kurier', o.n) ORDER BY o.termo)
              FROM (SELECT mt.termo_busca AS termo, count(f.kid) AS n FROM _ckt_mt mt
                    LEFT JOIN _ckt_kf f ON f.term = mt.term AND f.dia = d.dia
                    WHERE NOT mt.ativo GROUP BY 1) o), '[]'::jsonb),
    coalesce(p_origem, 'automatico'), now()
  FROM (SELECT dia FROM _ckt_stats UNION SELECT dia FROM _ckt_kf) d
  ON CONFLICT (data) DO UPDATE SET totais = EXCLUDED.totais, por_termo = EXCLUDED.por_termo, por_tribunal = EXCLUDED.por_tribunal,
    outro_termo = EXCLUDED.outro_termo, sem_base = EXCLUDED.sem_base, origem = EXCLUDED.origem, atualizado_em = now();
  GET DIAGNOSTICS v_dias = ROW_COUNT;

  INSERT INTO public.comparacoes_kurier_teste_itens AS i (data, lado, chave, termo, tribunal, processo, id_djen, id_kurier, id_djen_candidato,
    categoria, motivo, acao_sugerida, logins, entregue_em, onde_termo, trecho, tipo_publicacao, termo_relacionado)
  SELECT n.data, n.lado, n.chave, n.termo, n.tribunal, n.processo, n.id_djen, n.id_kurier, n.id_djen_candidato, n.categoria, n.motivo,
         n.acao_sugerida, n.logins, n.entregue_em, n.onde_termo, n.trecho, n.tipo_publicacao, n.termo_relacionado
  FROM _ckt_itens n
  ON CONFLICT (data, lado, chave) DO UPDATE SET termo = EXCLUDED.termo, tribunal = EXCLUDED.tribunal, processo = EXCLUDED.processo,
    id_djen = EXCLUDED.id_djen, id_kurier = EXCLUDED.id_kurier, id_djen_candidato = EXCLUDED.id_djen_candidato,
    categoria = EXCLUDED.categoria, motivo = EXCLUDED.motivo, acao_sugerida = EXCLUDED.acao_sugerida, logins = EXCLUDED.logins,
    entregue_em = EXCLUDED.entregue_em, onde_termo = EXCLUDED.onde_termo, trecho = EXCLUDED.trecho,
    tipo_publicacao = EXCLUDED.tipo_publicacao, termo_relacionado = EXCLUDED.termo_relacionado, atualizado_em = now();

  -- O que deixou de ser diferença sai da lista
  DELETE FROM public.comparacoes_kurier_teste_itens i
  WHERE i.data BETWEEN p_de AND p_ate
    AND NOT EXISTS (SELECT 1 FROM _ckt_itens n WHERE n.data = i.data AND n.lado = i.lado AND n.chave = i.chave);

  RETURN v_dias;
END
$fn$;
REVOKE ALL ON FUNCTION public.gerar_comparacao_kurier_teste(date, date, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gerar_comparacao_kurier_teste(date, date, text) TO service_role;

-- Últimos 5 dias úteis (chamada pela verificação pós-busca)
CREATE OR REPLACE FUNCTION public.atualizar_comparacao_kurier_teste_auto()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $fn$
DECLARE
  v_hoje date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
  v_de date;
BEGIN
  SELECT min(x.d) INTO v_de FROM (
    SELECT g::date AS d FROM generate_series(v_hoje - 9, v_hoje, interval '1 day') g
    WHERE extract(isodow FROM g) < 6 ORDER BY g DESC LIMIT 5) x;
  PERFORM public.gerar_comparacao_kurier_teste(coalesce(v_de, v_hoje - 6), v_hoje, 'automatico');
END
$fn$;
REVOKE ALL ON FUNCTION public.atualizar_comparacao_kurier_teste_auto() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.atualizar_comparacao_kurier_teste_auto() TO service_role;

-- Botão "Atualizar agora" (somente administradores)
CREATE OR REPLACE FUNCTION public.atualizar_comparacao_kurier_teste(p_de date, p_ate date)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $fn$
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'Apenas administradores podem atualizar a comparação.' USING ERRCODE = '42501';
  END IF;
  IF p_de IS NULL OR p_ate IS NULL OR p_ate < p_de OR p_ate - p_de > 6 THEN
    RAISE EXCEPTION 'Informe um período de até 7 dias por atualização.';
  END IF;
  RETURN public.gerar_comparacao_kurier_teste(p_de, p_ate, 'manual');
END
$fn$;
REVOKE ALL ON FUNCTION public.atualizar_comparacao_kurier_teste(date, date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.atualizar_comparacao_kurier_teste(date, date) TO authenticated, service_role;

-- Verificação pós-busca: acrescenta a comparação, sem mexer em Pautas/Distribuição
CREATE OR REPLACE FUNCTION public.pos_djen_servidor_gerar_tst()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF EXISTS (SELECT 1 FROM public.execucoes_servidor
             WHERE tipo='djen_paralela_servidor' AND status IN ('concluido','concluido_parcial')
               AND finalizado_em > now() - interval '16 minutes') THEN
    BEGIN PERFORM public.gerar_pautas_tst_auto(2);
    EXCEPTION WHEN others THEN RAISE WARNING 'gerar_pautas_tst_auto: %', SQLERRM; END;
    BEGIN PERFORM public.gerar_distribuicoes_tst_auto(7);
    EXCEPTION WHEN others THEN RAISE WARNING 'gerar_distribuicoes_tst_auto: %', SQLERRM; END;
  END IF;

  BEGIN
    IF extract(isodow FROM (now() AT TIME ZONE 'America/Sao_Paulo')) < 6
       AND (EXISTS (SELECT 1 FROM public.execucoes_servidor
                    WHERE tipo='djen_paralela_servidor' AND status IN ('concluido','concluido_parcial')
                      AND finalizado_em > now() - interval '16 minutes')
            OR EXISTS (SELECT 1 FROM public.kurier_execucoes
                       WHERE finalizado_em > now() - interval '16 minutes' AND coalesce(total_recebidas,0) > 0)) THEN
      PERFORM public.atualizar_comparacao_kurier_teste_auto();
    END IF;
  EXCEPTION WHEN others THEN RAISE WARNING 'comparacao_kurier_teste: %', SQLERRM; END;
END $function$;
REVOKE EXECUTE ON FUNCTION public.pos_djen_servidor_gerar_tst() FROM PUBLIC, anon, authenticated;

-- Carga inicial dos dias já conferidos
SELECT public.gerar_comparacao_kurier_teste('2026-12-17'::date, '2026-12-29'::date, 'carga_inicial');