CREATE OR REPLACE FUNCTION public.usuario_interno_ativo()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.ativo = true)
     AND EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = auth.uid() AND r.role <> 'cliente'::public.app_role)
$$;

REVOKE EXECUTE ON FUNCTION public.usuario_interno_ativo() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.usuario_interno_ativo() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.usuario_ativo_com_papel()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.ativo = true)
     AND EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = auth.uid())
$$;

REVOKE EXECUTE ON FUNCTION public.usuario_ativo_com_papel() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.usuario_ativo_com_papel() TO authenticated, service_role;

DO $$
DECLARE
  t text;
  fn text;
  alvo text[] := ARRAY['acompanhamento_especial_divergencias','alertas_audiencias','alertas_monitoramento','alertas_processos_nao_cadastrados','assuntos_coordenacao','audiencia_envolvidos','audiencias_advogados','audiencias_detectadas','audiencias_publicacoes','audiencias_publicacoes_descartadas','audiencias_publicacoes_processos','auditoria_distribuicao_tst','auditoria_tarefas','buscas_publicacao_resultados','checklist_itens','checklist_modelo_itens','checklist_modelos','classificacao_relatores_tst','classificacao_turmas_tst','clientes_grupos','comentarios_eventos','config_acompanhamento_especial','config_alerta_diferenca_djen','config_alertas_audiencias','config_alteracao_itens_terceiros','config_deteccao_coordenacao','config_judit_franquia','configuracoes_carga_benner','custas_processuais','dados_benner','dados_benner_processo_tags','dados_benner_responsaveis','depositos_recursais','distribuicoes_encontradas','distribuicoes_tst_arquivada_2026_06','dj_estaduais_conteudo','dj_estaduais_pdfs','dje_conteudo_indexado','dje_pdfs_diarios','dje_resultados_busca','djen_diario_index','djen_diario_index_requests','djen_diario_index_tribunais','djen_diario_publicacoes','djen_lotes','djen_runs','djen_tribunais_lote','documentos','documentos_texto_indexado','equipes_tst','evento_envolvidos','evento_responsaveis','execucoes_acompanhamento_especial','execucoes_servidor','execucoes_servidor_falhas','feriados_coordenacao','grupos_clientes','historico_alertas_enviados','historico_monitoramento','historico_reagendamentos_audiencia','intimacoes_detectadas','item_cobrancas','judit_anexos','judit_logs','jurisprudencia_stj_documentos','jurisprudencia_stj_importacoes','jurisprudencia_tribunais_cache','jurisprudencia_tst_cache','lembretes_audiencia','logs_captura_tribunal','materias_benner','materias_pedidos_oficiais','modelos_titulo_coordenacao','monitoramentos_eprocesso','notificacoes','ocorrencias_recorrentes_status','parametros_monitoramento_djen','partes_processo_benner','pautas_tst','pautas_tst_responsaveis','pecas_geradas','pedidos_por_dossie','pedidos_por_dossie_cargas','pedidos_processo','permissoes_situacao_tipo_tarefa','processos','processos_capturados','processos_responsaveis','publicacoes_djen','publicacoes_djen_descartadas','publicacoes_djen_execucoes','publicacoes_djen_global_hash','publicacoes_djen_processos','publicacoes_djen_servidor','publicacoes_djen_servidor_execucoes','publicacoes_stf','remessas_benner','remessas_benner_itens','remessas_benner_tags','repositorio_documentos','responsaveis_fixos_tipo_tarefa','resumos_monitoramento_djen','ritos_processuais','situacoes_envio_carga','subatividades_item','tarefa_envolvidos','tarefa_responsaveis','tarefas_publicacoes','tarefas_publicacoes_processos','tarefas_relacionadas','teses_juridicas','tipo_monitoramento','workers_djen_vps','workers_servidor','workflow_etapa_atividades','workflow_etapa_envolvidos','workflow_etapa_responsaveis','workflow_etapas','workflow_execucao_etapas','workflow_execucoes','workflows'];
BEGIN
  FOREACH t IN ARRAY alvo LOOP
    IF EXISTS (
      SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relname = t AND c.relkind IN ('r','p') AND c.relrowsecurity
    ) THEN
      EXECUTE format('DROP POLICY IF EXISTS somente_equipe_ativa ON public.%I', t);
      -- processos e documentos tambem atendem o portal do cliente: la vale conta ativa com qualquer perfil
      fn := CASE WHEN t IN ('processos','documentos') THEN 'usuario_ativo_com_papel' ELSE 'usuario_interno_ativo' END;
      EXECUTE format(
        'CREATE POLICY somente_equipe_ativa ON public.%I AS RESTRICTIVE FOR ALL TO authenticated USING ((SELECT public.%I())) WITH CHECK ((SELECT public.%I()))', t, fn, fn);
    ELSE
      RAISE NOTICE 'somente_equipe_ativa: % ignorada (nao e tabela com regras ativas)', t;
    END IF;
  END LOOP;
END $$;

DROP POLICY IF EXISTS somente_equipe_ativa_arquivos ON storage.objects;
CREATE POLICY somente_equipe_ativa_arquivos ON storage.objects
AS RESTRICTIVE FOR ALL TO authenticated
USING (
  bucket_id NOT IN ('documentos_processos','processos-autos','dje-pdfs','dj-estaduais-pdfs','cargas-benner-remessas','avatars','repositorio_documentos')
  OR (SELECT public.usuario_interno_ativo())
  OR (bucket_id IN ('documentos_processos','avatars') AND (SELECT public.usuario_ativo_com_papel()))
)
WITH CHECK (
  bucket_id NOT IN ('documentos_processos','processos-autos','dje-pdfs','dj-estaduais-pdfs','cargas-benner-remessas','avatars','repositorio_documentos')
  OR (SELECT public.usuario_interno_ativo())
  OR (bucket_id IN ('documentos_processos','avatars') AND (SELECT public.usuario_ativo_com_papel()))
);