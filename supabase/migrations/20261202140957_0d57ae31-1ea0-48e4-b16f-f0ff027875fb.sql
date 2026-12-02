SET LOCAL session_replication_role = replica;
DO $$
DECLARE c uuid := '968631d0-6659-46f1-b45d-899892cb0121';
BEGIN
PERFORM set_config('app.sem_notificacao','1',true);

CREATE TEMP TABLE _s ON COMMIT DROP AS
SELECT x.* FROM public.stage_projuris_civel_0111_1311 st,
 jsonb_to_recordset(st.dados) AS x(cd text, tar text, titulo text, sub text, tr text, st text, dc date, hc text, db date, dp date, hp text, df date, hf text, dcon date, hcon text, link text, obs text, cpor text, conpor text, marc text, com text, resp jsonb);

CREATE TEMP TABLE _per ON COMMIT DROP AS
SELECT id, identificador_projuris FROM public.tarefas
WHERE coordenacao_id = c AND origem = 'projuris'
  AND coalesce(data_fatal, data_vencimento) BETWEEN '2026-11-01' AND '2026-11-13';

CREATE TABLE public.backup_projuris_civel_0111_1311_tarefas AS SELECT t.* FROM public.tarefas t JOIN _per p ON p.id = t.id;
CREATE TABLE public.backup_projuris_civel_0111_1311_resp AS SELECT r.* FROM public.tarefa_responsaveis r JOIN _per p ON p.id = r.tarefa_id;
CREATE TABLE public.backup_projuris_civel_0111_1311_com AS SELECT m.* FROM public.comentarios_tarefas m JOIN _per p ON p.id = m.tarefa_id;
GRANT ALL ON public.backup_projuris_civel_0111_1311_tarefas, public.backup_projuris_civel_0111_1311_resp, public.backup_projuris_civel_0111_1311_com TO service_role;
ALTER TABLE public.backup_projuris_civel_0111_1311_tarefas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.backup_projuris_civel_0111_1311_resp ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.backup_projuris_civel_0111_1311_com ENABLE ROW LEVEL SECURITY;

UPDATE public.tarefas t SET
  titulo = coalesce(s.titulo, t.titulo),
  status = s.st::public.status_tarefa,
  tipo_registro = coalesce(s.tr, t.tipo_registro),
  descricao = s.obs,
  observacoes = CASE WHEN s.sub IS NOT NULL AND coalesce(t.observacoes,'') NOT LIKE '%Subtítulo (Projuris): '||s.sub||'%'
                     THEN concat_ws(E'\n', t.observacoes, 'Subtítulo (Projuris): '||s.sub) ELSE t.observacoes END,
  data_criacao_projuris = s.dc, hora_criacao = s.hc,
  data_base = s.db, data_prevista = s.dp, hora_prevista = s.hp,
  data_fatal = s.df, hora_fatal = s.hf, data_vencimento = coalesce(s.df, s.dp, t.data_vencimento),
  data_cumprimento = CASE WHEN s.dcon IS NOT NULL THEN ((s.dcon::text||' '||coalesce(s.hcon,'12:00'))::timestamp AT TIME ZONE 'America/Sao_Paulo') END,
  hora_conclusao = s.hcon,
  link_local = s.link, criado_por_nome = s.cpor, concluido_por_nome = s.conpor, marcadores = s.marc,
  responsavel_id = coalesce((s.resp->>0)::uuid, t.responsavel_id),
  updated_at = now()
FROM _s s JOIN _per p ON p.identificador_projuris = s.cd
WHERE t.id = p.id;

DELETE FROM public.tarefa_responsaveis r USING _s s JOIN _per p ON p.identificador_projuris = s.cd
WHERE r.tarefa_id = p.id AND jsonb_array_length(s.resp) > 0
  AND NOT (s.resp ? r.usuario_id::text);
INSERT INTO public.tarefa_responsaveis (tarefa_id, usuario_id)
SELECT DISTINCT p.id, u::uuid FROM _s s JOIN _per p ON p.identificador_projuris = s.cd, jsonb_array_elements_text(s.resp) u
WHERE NOT EXISTS (SELECT 1 FROM public.tarefa_responsaveis r WHERE r.tarefa_id = p.id AND r.usuario_id = u::uuid);

INSERT INTO public.comentarios_tarefas (tarefa_id, autor_id, conteudo)
SELECT p.id, 'a318c5eb-c2cc-480a-952a-5c2a42b85fc6', s.com
FROM _s s JOIN _per p ON p.identificador_projuris = s.cd
WHERE s.com IS NOT NULL AND NOT EXISTS (
  SELECT 1 FROM public.comentarios_tarefas m WHERE m.tarefa_id = p.id
  AND (lower(trim(m.conteudo)) = lower(trim(s.com)) OR position(lower(trim(s.com)) IN lower(m.conteudo)) > 0));

UPDATE public.tarefas t SET status = 'cancelado_oculto', updated_at = now()
FROM _per p WHERE t.id = p.id AND t.status <> 'cancelado_oculto'
  AND NOT EXISTS (SELECT 1 FROM _s s WHERE s.cd = p.identificador_projuris);
END $$;