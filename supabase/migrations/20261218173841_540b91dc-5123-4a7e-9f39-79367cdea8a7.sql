CREATE TABLE public.saneamentos_carteira (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  coordenacao_id uuid NOT NULL REFERENCES public.coordenacoes(id) ON DELETE CASCADE,
  iniciado_por uuid,
  iniciado_em timestamptz NOT NULL DEFAULT now(),
  finalizado_em timestamptz,
  status text NOT NULL DEFAULT 'em_andamento',
  total_processos integer NOT NULL DEFAULT 0,
  consultados integer NOT NULL DEFAULT 0,
  com_novidade integer NOT NULL DEFAULT 0,
  movimentacoes_vistas integer NOT NULL DEFAULT 0,
  movimentacoes_novas integer NOT NULL DEFAULT 0,
  sem_dados integer NOT NULL DEFAULT 0,
  falhas integer NOT NULL DEFAULT 0,
  ja_em_consulta integer NOT NULL DEFAULT 0,
  nao_consultados integer NOT NULL DEFAULT 0,
  divergencias integer NOT NULL DEFAULT 0,
  partes_atualizadas integer NOT NULL DEFAULT 0,
  andamentos_registrados integer NOT NULL DEFAULT 0,
  campos_preenchidos integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX saneamentos_carteira_coord_idx ON public.saneamentos_carteira (coordenacao_id, iniciado_em DESC);
GRANT SELECT ON public.saneamentos_carteira TO authenticated;
GRANT ALL ON public.saneamentos_carteira TO service_role;
ALTER TABLE public.saneamentos_carteira ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Membros da coordenacao veem saneamentos" ON public.saneamentos_carteira
  FOR SELECT TO authenticated USING (public.is_membro_coordenacao(coordenacao_id));

CREATE TABLE public.saneamentos_carteira_itens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  saneamento_id uuid NOT NULL REFERENCES public.saneamentos_carteira(id) ON DELETE CASCADE,
  processo_id uuid REFERENCES public.processos(id) ON DELETE SET NULL,
  numero text,
  partes text,
  situacao text NOT NULL DEFAULT 'nao_consultado',
  motivo text,
  erro text,
  movimentacoes_vistas integer NOT NULL DEFAULT 0,
  movimentacoes_novas integer NOT NULL DEFAULT 0,
  partes_atualizadas integer NOT NULL DEFAULT 0,
  andamentos_registrados integer NOT NULL DEFAULT 0,
  campos_preenchidos integer NOT NULL DEFAULT 0,
  divergencias integer NOT NULL DEFAULT 0,
  campos_divergentes text[] NOT NULL DEFAULT '{}',
  categorias_ia jsonb,
  resumo_ia_pendente boolean NOT NULL DEFAULT false,
  consultado_em timestamptz,
  execucao_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (saneamento_id, processo_id)
);
CREATE INDEX saneamentos_carteira_itens_processo_idx ON public.saneamentos_carteira_itens (processo_id, consultado_em DESC);
GRANT SELECT ON public.saneamentos_carteira_itens TO authenticated;
GRANT ALL ON public.saneamentos_carteira_itens TO service_role;
ALTER TABLE public.saneamentos_carteira_itens ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Membros da coordenacao veem itens do saneamento" ON public.saneamentos_carteira_itens
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.saneamentos_carteira s
            WHERE s.id = saneamento_id AND public.is_membro_coordenacao(s.coordenacao_id))
  );

-- Totais do cabeçalho sempre somados a partir dos itens (uma única conta).
CREATE OR REPLACE FUNCTION public.recalcular_saneamento_carteira(_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _pendentes integer;
BEGIN
  SELECT count(*) INTO _pendentes FROM saneamentos_carteira_itens
   WHERE saneamento_id = _id AND consultado_em IS NULL;
  UPDATE saneamentos_carteira s SET
    total_processos = t.total,
    consultados = t.consultados, com_novidade = t.com_novidade,
    movimentacoes_vistas = t.vistas, movimentacoes_novas = t.novas,
    sem_dados = t.sem_dados, falhas = t.falhas, ja_em_consulta = t.ja,
    nao_consultados = t.nao, divergencias = t.diverg, partes_atualizadas = t.partes,
    andamentos_registrados = t.andamentos, campos_preenchidos = t.campos,
    status = CASE WHEN _pendentes = 0 THEN 'concluido' ELSE s.status END,
    finalizado_em = CASE WHEN _pendentes = 0 THEN COALESCE(s.finalizado_em, now()) ELSE s.finalizado_em END,
    updated_at = now()
  FROM (
    SELECT count(*) total,
      count(*) FILTER (WHERE situacao IN ('com_novidade','sem_novidade')) consultados,
      count(*) FILTER (WHERE situacao = 'com_novidade') com_novidade,
      COALESCE(sum(movimentacoes_vistas),0) vistas, COALESCE(sum(movimentacoes_novas),0) novas,
      count(*) FILTER (WHERE situacao = 'sem_dados') sem_dados,
      count(*) FILTER (WHERE situacao = 'falha') falhas,
      count(*) FILTER (WHERE situacao = 'ja_em_consulta') ja,
      count(*) FILTER (WHERE situacao = 'nao_consultado') nao,
      COALESCE(sum(divergencias),0) diverg, COALESCE(sum(partes_atualizadas),0) partes,
      COALESCE(sum(andamentos_registrados),0) andamentos, COALESCE(sum(campos_preenchidos),0) campos
    FROM saneamentos_carteira_itens WHERE saneamento_id = _id
  ) t
  WHERE s.id = _id;
END $$;
REVOKE ALL ON FUNCTION public.recalcular_saneamento_carteira(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.recalcular_saneamento_carteira(uuid) TO service_role;

-- Abre um saneamento: só membro da coordenação, só processos dela em Acompanhamento Especial que a pessoa enxerga.
CREATE OR REPLACE FUNCTION public.iniciar_saneamento_carteira(_coordenacao_id uuid, _processo_ids uuid[])
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _id uuid; _n integer;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Entre no sistema para fazer o saneamento.'; END IF;
  IF NOT public.is_membro_coordenacao(_coordenacao_id) THEN
    RAISE EXCEPTION 'Você não participa desta coordenação.';
  END IF;
  INSERT INTO saneamentos_carteira (coordenacao_id, iniciado_por) VALUES (_coordenacao_id, auth.uid()) RETURNING id INTO _id;
  INSERT INTO saneamentos_carteira_itens (saneamento_id, processo_id, numero, partes)
  SELECT _id, p.id, p.numero, NULLIF(concat_ws(' × ', NULLIF(p.polo_ativo,''), NULLIF(p.polo_passivo,'')), '')
    FROM processos p
   WHERE p.id = ANY(_processo_ids)
     AND p.coordenacao_id = _coordenacao_id
     AND p.acompanhamento_especial = true
     AND public.can_access_processo(auth.uid(), p.id);
  GET DIAGNOSTICS _n = ROW_COUNT;
  IF _n = 0 THEN RAISE EXCEPTION 'Nenhum dos processos escolhidos está em Acompanhamento Especial nesta coordenação.'; END IF;
  UPDATE saneamentos_carteira SET total_processos = _n, nao_consultados = _n WHERE id = _id;
  RETURN _id;
END $$;
REVOKE ALL ON FUNCTION public.iniciar_saneamento_carteira(uuid, uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.iniciar_saneamento_carteira(uuid, uuid[]) TO authenticated;

-- Encerra o que ficou pela metade: fica "interrompido" até alguém mandar continuar.
CREATE OR REPLACE FUNCTION public.encerrar_saneamento_carteira(_id uuid)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _coord uuid; _status text;
BEGIN
  SELECT coordenacao_id INTO _coord FROM saneamentos_carteira WHERE id = _id;
  IF _coord IS NULL OR auth.uid() IS NULL OR NOT public.is_membro_coordenacao(_coord) THEN
    RAISE EXCEPTION 'Saneamento não encontrado.';
  END IF;
  PERFORM public.recalcular_saneamento_carteira(_id);
  UPDATE saneamentos_carteira SET status = 'interrompido', finalizado_em = now(), updated_at = now()
   WHERE id = _id AND status = 'em_andamento';
  SELECT status INTO _status FROM saneamentos_carteira WHERE id = _id;
  RETURN _status;
END $$;
REVOKE ALL ON FUNCTION public.encerrar_saneamento_carteira(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.encerrar_saneamento_carteira(uuid) TO authenticated;

-- Histórico: saneamentos feitos antes desta tela, a partir do registro das execuções.
WITH antigos AS (
  SELECT e.id AS exec_id, e.invocado_por, e.iniciado_em, e.finalizado_em, r.value AS r,
         p.id AS processo_id, p.coordenacao_id, p.polo_ativo, p.polo_passivo
    FROM execucoes_acompanhamento_especial e
    CROSS JOIN LATERAL jsonb_array_elements(e.detalhes->'resultados') r
    JOIN processos p ON p.id = (r.value->>'processo_id')::uuid
   WHERE e.detalhes->>'tipo' = 'saneamento' AND p.coordenacao_id IS NOT NULL
), cab AS (
  INSERT INTO saneamentos_carteira (id, coordenacao_id, iniciado_por, iniciado_em, finalizado_em, status)
  SELECT DISTINCT ON (exec_id, coordenacao_id) gen_random_uuid(), coordenacao_id, invocado_por, iniciado_em, finalizado_em, 'concluido'
    FROM antigos
  RETURNING id, coordenacao_id, iniciado_em
)
INSERT INTO saneamentos_carteira_itens (
  saneamento_id, processo_id, numero, partes, situacao, motivo, erro, movimentacoes_vistas, movimentacoes_novas,
  partes_atualizadas, andamentos_registrados, campos_preenchidos, divergencias, campos_divergentes, consultado_em, execucao_id)
SELECT c.id, a.processo_id, a.r->>'numero',
  NULLIF(concat_ws(' × ', NULLIF(a.polo_ativo,''), NULLIF(a.polo_passivo,'')), ''),
  CASE WHEN a.r->>'skipped' = 'consulta-em-andamento' THEN 'ja_em_consulta'
       WHEN a.r->>'skipped' IS NOT NULL THEN 'nao_consultado'
       WHEN a.r->>'erro' IS NOT NULL AND a.r->>'falha' = 'sem_dados' THEN 'sem_dados'
       WHEN a.r->>'erro' IS NOT NULL THEN 'falha'
       WHEN COALESCE((a.r->>'novos')::int, 0) > 0 THEN 'com_novidade' ELSE 'sem_novidade' END,
  a.r->>'skipped', a.r->>'erro',
  COALESCE((a.r->>'total_steps')::int, 0), COALESCE((a.r->>'novos')::int, 0),
  COALESCE((a.r->'sync'->>'partes')::int, 0), COALESCE((a.r->'sync'->>'andamentos')::int, 0),
  COALESCE((a.r->'sync'->>'campos_preenchidos')::int, 0), COALESCE((a.r->'sync'->>'divergencias')::int, 0),
  COALESCE((SELECT array_agg(d.campo ORDER BY d.campo) FROM acompanhamento_especial_divergencias d
             WHERE d.execucao_id = a.exec_id AND d.processo_id = a.processo_id), '{}'),
  COALESCE(a.finalizado_em, a.iniciado_em), a.exec_id
FROM antigos a JOIN cab c ON c.coordenacao_id = a.coordenacao_id AND c.iniciado_em = a.iniciado_em;

DO $$ DECLARE s record; BEGIN
  FOR s IN SELECT id FROM public.saneamentos_carteira LOOP
    PERFORM public.recalcular_saneamento_carteira(s.id);
  END LOOP;
END $$;