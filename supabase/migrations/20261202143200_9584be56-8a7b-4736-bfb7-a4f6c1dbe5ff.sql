SET LOCAL session_replication_role = replica;
DO $$
DECLARE c uuid := '968631d0-6659-46f1-b45d-899892cb0121';
BEGIN
PERFORM set_config('app.sem_notificacao','1',true);
CREATE TEMP TABLE _s ON COMMIT DROP AS
SELECT x.*, (SELECT pr.id FROM public.processos pr WHERE pr.numero IN (x.cnj, regexp_replace(x.cnj,'\D','','g'))
             ORDER BY (pr.coordenacao_id = c) DESC LIMIT 1) AS pid
FROM public.stage_projuris_civel_novas st,
 jsonb_to_recordset(st.dados) AS x(cd text, tar text, cnj text, tipo text, titulo text, sub text, tr text, st text, dc date, hc text, db date, dp date, hp text, df date, hf text, dcon date, hcon text, link text, obs text, cpor text, conpor text, marc text, com text, resp jsonb)
WHERE NOT EXISTS (SELECT 1 FROM public.tarefas t WHERE t.coordenacao_id = c AND t.identificador_projuris = x.cd);

INSERT INTO public.tarefas (processo_id, coordenacao_id, titulo, descricao, observacoes, status, prioridade, tipo_tarefa, tipo_registro, origem,
  identificador_projuris, data_criacao_projuris, hora_criacao, data_base, data_prevista, hora_prevista, data_fatal, hora_fatal, data_vencimento,
  data_cumprimento, hora_conclusao, link_local, criado_por_nome, concluido_por_nome, marcadores, responsavel_id, criado_por)
SELECT s.pid, c, coalesce(s.titulo, s.tipo), s.obs,
  concat_ws(E'\n', CASE WHEN s.pid IS NULL THEN 'Sem processo vinculado no Relatório de Atividades' END,
            'Identificador Projuris: '||s.tar, 'Criada por (Projuris): '||s.cpor, 'Subtítulo (Projuris): '||s.sub),
  s.st::public.status_tarefa, 'media', s.tipo, s.tr, 'projuris',
  s.cd, s.dc, s.hc, s.db, s.dp, s.hp, s.df, s.hf, coalesce(s.df, s.dp),
  CASE WHEN s.dcon IS NOT NULL THEN ((s.dcon::text||' '||coalesce(s.hcon,'12:00'))::timestamp AT TIME ZONE 'America/Sao_Paulo') END,
  s.hcon, s.link, s.cpor, s.conpor, s.marc, (s.resp->>0)::uuid, 'a318c5eb-c2cc-480a-952a-5c2a42b85fc6'
FROM _s s;

INSERT INTO public.tarefa_responsaveis (tarefa_id, usuario_id)
SELECT DISTINCT t.id, u::uuid FROM _s s JOIN public.tarefas t ON t.coordenacao_id = c AND t.identificador_projuris = s.cd,
 jsonb_array_elements_text(s.resp) u;

INSERT INTO public.comentarios_tarefas (tarefa_id, autor_id, conteudo)
SELECT t.id, 'a318c5eb-c2cc-480a-952a-5c2a42b85fc6', s.com
FROM _s s JOIN public.tarefas t ON t.coordenacao_id = c AND t.identificador_projuris = s.cd WHERE s.com IS NOT NULL;
END $$;
DROP TABLE public.stage_projuris_civel_novas;