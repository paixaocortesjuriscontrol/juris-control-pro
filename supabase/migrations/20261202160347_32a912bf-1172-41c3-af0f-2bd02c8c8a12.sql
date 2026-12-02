SET LOCAL session_replication_role = replica;
CREATE TABLE IF NOT EXISTS public.backup_projuris_civel_compromissos_20261202 AS SELECT t.* FROM public.tarefas t WHERE false;
GRANT ALL ON public.backup_projuris_civel_compromissos_20261202 TO service_role;
ALTER TABLE public.backup_projuris_civel_compromissos_20261202 ENABLE ROW LEVEL SECURITY;
DO $$
DECLARE c uuid := '968631d0-6659-46f1-b45d-899892cb0121';
BEGIN
PERFORM set_config('app.sem_notificacao','1',true);
CREATE TEMP TABLE _s ON COMMIT DROP AS
SELECT x.*, (SELECT pr.id FROM public.processos pr WHERE x.cnj IS NOT NULL AND pr.numero IN (x.cnj, regexp_replace(x.cnj,'\D','','g')) ORDER BY (pr.coordenacao_id=c) DESC LIMIT 1) pid,
 (SELECT t.id FROM public.tarefas t WHERE t.coordenacao_id=c AND t.observacoes LIKE '%Identificador Projuris: '||x.tar||'%' ORDER BY t.created_at LIMIT 1) tid
FROM jsonb_to_recordset((SELECT content::jsonb FROM net._http_response WHERE id=6183)) x(tar text, cl text, tipo text, titulo text, obs text, cnj text, dc date, dp date, hp text, dcon date, resp jsonb);

INSERT INTO public.backup_projuris_civel_compromissos_20261202 SELECT t.* FROM public.tarefas t JOIN _s s ON s.tid=t.id;

UPDATE public.tarefas t SET status='cumprido', titulo=coalesce(s.titulo,t.titulo), descricao=coalesce(s.obs,t.descricao),
  processo_id=coalesce(t.processo_id,s.pid), data_prevista=coalesce(s.dp,t.data_prevista), hora_prevista=coalesce(s.hp,t.hora_prevista),
  data_vencimento=coalesce(t.data_fatal,s.dp,t.data_vencimento),
  data_cumprimento=((s.dcon::text||' 12:00')::timestamp AT TIME ZONE 'America/Sao_Paulo'), updated_at=now()
FROM _s s WHERE s.tid=t.id;

INSERT INTO public.tarefas (processo_id, coordenacao_id, titulo, descricao, observacoes, status, prioridade, tipo_tarefa, tipo_registro, origem,
  identificador_projuris, data_criacao_projuris, data_base, data_prevista, hora_prevista, data_vencimento, data_cumprimento, responsavel_id, criado_por)
SELECT s.pid, c, s.titulo, s.obs,
  concat_ws(E'\n', CASE WHEN s.pid IS NULL THEN 'Sem processo vinculado no Relatório de Atividades' END,
   'Identificador Projuris: '||s.tar, 'Classificação Projuris: '||s.cl, 'Origem: planilha de compromissos 01/11 a 13/11'),
  'cumprido', 'media', s.tipo, 'tarefa', 'projuris', s.tar, s.dc, s.dp, s.dp, s.hp, s.dp,
  ((s.dcon::text||' 12:00')::timestamp AT TIME ZONE 'America/Sao_Paulo'), (s.resp->>0)::uuid, 'a318c5eb-c2cc-480a-952a-5c2a42b85fc6'
FROM _s s WHERE s.tid IS NULL;

INSERT INTO public.tarefa_responsaveis (tarefa_id, usuario_id)
SELECT DISTINCT t.id, u::uuid FROM _s s
 JOIN public.tarefas t ON t.id = coalesce(s.tid,(SELECT t2.id FROM public.tarefas t2 WHERE t2.coordenacao_id=c AND t2.identificador_projuris=s.tar AND t2.origem='projuris' LIMIT 1)),
 jsonb_array_elements_text(s.resp) u
WHERE NOT EXISTS (SELECT 1 FROM public.tarefa_responsaveis r WHERE r.tarefa_id=t.id AND r.usuario_id=u::uuid);
END $$;