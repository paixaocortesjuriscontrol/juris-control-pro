CREATE TABLE public.audiencias_workflows (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 audiencia_id uuid NOT NULL REFERENCES public.audiencias_detectadas(id) ON DELETE CASCADE,
 execucao_id uuid NOT NULL REFERENCES public.workflow_execucoes(id) ON DELETE CASCADE,
 criado_por uuid DEFAULT auth.uid(),
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(audiencia_id,execucao_id)
);
GRANT SELECT,INSERT,DELETE ON public.audiencias_workflows TO authenticated;
GRANT ALL ON public.audiencias_workflows TO service_role;
ALTER TABLE public.audiencias_workflows ENABLE ROW LEVEL SECURITY;
CREATE POLICY vinculos_wf_visiveis ON public.audiencias_workflows FOR SELECT TO authenticated USING (EXISTS(SELECT 1 FROM public.audiencias_detectadas a WHERE a.id=audiencia_id) AND EXISTS(SELECT 1 FROM public.workflow_execucoes e WHERE e.id=execucao_id));
CREATE POLICY vinculos_wf_incluir ON public.audiencias_workflows FOR INSERT TO authenticated WITH CHECK (criado_por=(SELECT auth.uid()) AND EXISTS(SELECT 1 FROM public.audiencias_detectadas a WHERE a.id=audiencia_id) AND EXISTS(SELECT 1 FROM public.workflow_execucoes e WHERE e.id=execucao_id));
CREATE POLICY vinculos_wf_remover ON public.audiencias_workflows FOR DELETE TO authenticated USING (EXISTS(SELECT 1 FROM public.audiencias_detectadas a WHERE a.id=audiencia_id) AND EXISTS(SELECT 1 FROM public.workflow_execucoes e WHERE e.id=execucao_id));
CREATE INDEX audiencias_workflows_execucao_idx ON public.audiencias_workflows(execucao_id);
CREATE INDEX audiencias_workflows_autor_idx ON public.audiencias_workflows(criado_por);

CREATE FUNCTION public.validar_audiencia_workflow() RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$
DECLARE a public.audiencias_detectadas; e public.workflow_execucoes; n integer;
BEGIN
 IF TG_OP='DELETE' AND pg_trigger_depth()>1 THEN RETURN OLD; END IF;
 IF auth.uid() IS NOT NULL THEN
  UPDATE public.audiencias_detectadas SET updated_at=updated_at WHERE id=COALESCE(NEW.audiencia_id,OLD.audiencia_id);
  GET DIAGNOSTICS n=ROW_COUNT;
  IF n<>1 THEN RAISE EXCEPTION 'Você não pode alterar os vínculos desta audiência.' USING ERRCODE='42501'; END IF;
 END IF;
 SELECT * INTO a FROM public.audiencias_detectadas WHERE id=COALESCE(NEW.audiencia_id,OLD.audiencia_id) FOR UPDATE;
 IF auth.uid() IS NOT NULL AND NOT public.pode_configurar_agendamento(auth.uid(),a.coordenacao_id,'audiencia') THEN RAISE EXCEPTION 'Sua coordenação só permite mudar a situação deste agendamento.' USING ERRCODE='42501'; END IF;
 IF TG_OP='DELETE' THEN RETURN OLD; END IF;
 SELECT * INTO e FROM public.workflow_execucoes WHERE id=NEW.execucao_id FOR SHARE;
 IF a.id IS NULL OR e.id IS NULL THEN RAISE EXCEPTION 'Audiência ou workflow não disponível.'; END IF;
 IF a.coordenacao_id IS NULL THEN RAISE EXCEPTION 'Defina a coordenação da audiência antes de vincular workflows.'; END IF;
 IF auth.uid() IS NOT NULL AND e.coordenacao_id IS DISTINCT FROM a.coordenacao_id
    AND NOT public.has_role(auth.uid(),'admin'::public.app_role)
    AND NOT EXISTS(SELECT 1 FROM public.membros_coordenacao m WHERE m.coordenacao_id=e.coordenacao_id AND m.usuario_id=auth.uid())
    AND NOT EXISTS(SELECT 1 FROM public.coordenacoes c WHERE c.id=e.coordenacao_id AND c.coordenador_id=auth.uid())
 THEN RAISE EXCEPTION 'O workflow pertence a uma coordenação à qual você não tem acesso.' USING ERRCODE='42501'; END IF;
 NEW.criado_por=coalesce(auth.uid(),NEW.criado_por); RETURN NEW;
END $$;
CREATE TRIGGER validar_audiencia_workflow BEFORE INSERT OR DELETE ON public.audiencias_workflows FOR EACH ROW EXECUTE FUNCTION public.validar_audiencia_workflow();

CREATE FUNCTION public.auditar_audiencia_workflow() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE r public.audiencias_workflows; a public.audiencias_detectadas;
BEGIN
 IF auth.uid() IS NULL THEN RETURN COALESCE(NEW,OLD); END IF;
 r=COALESCE(NEW,OLD); SELECT * INTO a FROM public.audiencias_detectadas WHERE id=r.audiencia_id;
 IF a.id IS NULL THEN RETURN COALESCE(NEW,OLD); END IF;
 INSERT INTO public.auditoria_tarefas(usuario_id,acao,sucesso,dados_entrada,dados_saida,origem,processo_id,tarefa_id,tipo_item,coordenacao_id)
 VALUES(auth.uid(), CASE WHEN TG_OP='INSERT' THEN 'vincular_workflow' ELSE 'desvincular_workflow' END,true,
 CASE WHEN TG_OP='DELETE' THEN to_jsonb(r) END,CASE WHEN TG_OP='INSERT' THEN to_jsonb(r) END,'audiencias_workflows',a.processo_id,r.audiencia_id,'audiencia',a.coordenacao_id);
 RETURN COALESCE(NEW,OLD);
END $$;
CREATE TRIGGER auditar_audiencia_workflow AFTER INSERT OR DELETE ON public.audiencias_workflows FOR EACH ROW EXECUTE FUNCTION public.auditar_audiencia_workflow();

CREATE FUNCTION public.sincronizar_audiencia_workflows(p_audiencia_id uuid,p_execucao_ids uuid[]) RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$
DECLARE n integer;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Entre na sua conta.' USING ERRCODE='42501'; END IF;
 IF p_execucao_ids IS NULL THEN RAISE EXCEPTION 'Seleção de workflows inválida.'; END IF;
 UPDATE public.audiencias_detectadas SET updated_at=updated_at WHERE id=p_audiencia_id;
 GET DIAGNOSTICS n=ROW_COUNT;
 IF n<>1 THEN RAISE EXCEPTION 'Você não pode alterar os vínculos desta audiência.' USING ERRCODE='42501'; END IF;
 INSERT INTO public.audiencias_workflows(audiencia_id,execucao_id)
 SELECT p_audiencia_id,x FROM (SELECT DISTINCT unnest(p_execucao_ids) x) s
 WHERE NOT EXISTS(SELECT 1 FROM public.audiencias_workflows aw WHERE aw.audiencia_id=p_audiencia_id AND aw.execucao_id=x);
 DELETE FROM public.audiencias_workflows WHERE audiencia_id=p_audiencia_id AND NOT(execucao_id=ANY(p_execucao_ids));
END $$;
REVOKE ALL ON FUNCTION public.sincronizar_audiencia_workflows(uuid,uuid[]) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.sincronizar_audiencia_workflows(uuid,uuid[]) TO authenticated;
REVOKE ALL ON FUNCTION public.validar_audiencia_workflow(),public.auditar_audiencia_workflow() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.validar_audiencia_workflow() TO authenticated;