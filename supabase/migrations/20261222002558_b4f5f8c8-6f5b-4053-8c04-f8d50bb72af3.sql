CREATE TABLE public.audiencias_prazos (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 audiencia_id uuid NOT NULL REFERENCES public.audiencias_detectadas(id) ON DELETE CASCADE,
 prazo_id uuid NOT NULL REFERENCES public.tarefas(id) ON DELETE CASCADE,
 criado_por uuid DEFAULT auth.uid(), created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(audiencia_id,prazo_id)
);
GRANT SELECT,INSERT,DELETE ON public.audiencias_prazos TO authenticated;
GRANT ALL ON public.audiencias_prazos TO service_role;
ALTER TABLE public.audiencias_prazos ENABLE ROW LEVEL SECURITY;
CREATE POLICY vinculos_visiveis ON public.audiencias_prazos FOR SELECT TO authenticated USING (EXISTS(SELECT 1 FROM public.audiencias_detectadas a WHERE a.id=audiencia_id) AND EXISTS(SELECT 1 FROM public.tarefas t WHERE t.id=prazo_id));
CREATE POLICY vinculos_incluir ON public.audiencias_prazos FOR INSERT TO authenticated WITH CHECK (criado_por=auth.uid() AND EXISTS(SELECT 1 FROM public.audiencias_detectadas a WHERE a.id=audiencia_id) AND EXISTS(SELECT 1 FROM public.tarefas t WHERE t.id=prazo_id));
CREATE POLICY vinculos_remover ON public.audiencias_prazos FOR DELETE TO authenticated USING (EXISTS(SELECT 1 FROM public.audiencias_detectadas a WHERE a.id=audiencia_id) AND EXISTS(SELECT 1 FROM public.tarefas t WHERE t.id=prazo_id));
CREATE INDEX audiencias_prazos_prazo_idx ON public.audiencias_prazos(prazo_id);
CREATE INDEX audiencias_prazos_autor_idx ON public.audiencias_prazos(criado_por);
CREATE FUNCTION public.validar_audiencia_prazo() RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$
DECLARE a public.audiencias_detectadas; t public.tarefas; n integer;
BEGIN
 IF auth.uid() IS NOT NULL THEN
  UPDATE public.audiencias_detectadas SET updated_at=updated_at WHERE id=COALESCE(NEW.audiencia_id,OLD.audiencia_id);
  GET DIAGNOSTICS n=ROW_COUNT;
  IF n<>1 THEN RAISE EXCEPTION 'Você não pode alterar os vínculos desta audiência.' USING ERRCODE='42501'; END IF;
 END IF;
 IF TG_OP='DELETE' THEN RETURN OLD; END IF;
 SELECT * INTO a FROM public.audiencias_detectadas WHERE id=NEW.audiencia_id FOR UPDATE;
 SELECT * INTO t FROM public.tarefas WHERE id=NEW.prazo_id FOR SHARE;
 IF a.id IS NULL OR t.id IS NULL THEN RAISE EXCEPTION 'Audiência ou prazo não disponível.'; END IF;
 IF upper(coalesce(t.tipo_registro,''))<>'PRAZO' AND upper(coalesce(t.tipo_tarefa,'')) NOT LIKE 'PRAZO%' THEN RAISE EXCEPTION 'Selecione uma atividade do tipo prazo.'; END IF;
 IF a.coordenacao_id IS NULL OR a.coordenacao_id IS DISTINCT FROM t.coordenacao_id THEN RAISE EXCEPTION 'O prazo deve pertencer à mesma coordenação da audiência.'; END IF;
 IF t.processo_id IS NOT NULL AND t.processo_id IS DISTINCT FROM a.processo_id THEN RAISE EXCEPTION 'O prazo pertence a outro processo.'; END IF;
 NEW.criado_por=coalesce(auth.uid(),NEW.criado_por); NEW.updated_at=now(); RETURN NEW;
END $$;
CREATE TRIGGER validar_audiencia_prazo BEFORE INSERT OR DELETE ON public.audiencias_prazos FOR EACH ROW EXECUTE FUNCTION public.validar_audiencia_prazo();
CREATE FUNCTION public.auditar_audiencia_prazo() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE r public.audiencias_prazos; a public.audiencias_detectadas;
BEGIN
 IF auth.uid() IS NULL THEN RETURN COALESCE(NEW,OLD); END IF;
 r=COALESCE(NEW,OLD); SELECT * INTO a FROM public.audiencias_detectadas WHERE id=r.audiencia_id;
 INSERT INTO public.auditoria_tarefas(usuario_id,acao,sucesso,dados_entrada,dados_saida,origem,processo_id,tarefa_id,tipo_item,coordenacao_id)
 VALUES(auth.uid(), CASE WHEN TG_OP='INSERT' THEN 'vincular_prazo' ELSE 'desvincular_prazo' END,true,
 CASE WHEN TG_OP='DELETE' THEN to_jsonb(r) END,CASE WHEN TG_OP='INSERT' THEN to_jsonb(r) END,'audiencias_prazos',a.processo_id,r.audiencia_id,'audiencia',a.coordenacao_id);
 RETURN COALESCE(NEW,OLD);
END $$;
CREATE TRIGGER auditar_audiencia_prazo AFTER INSERT OR DELETE ON public.audiencias_prazos FOR EACH ROW EXECUTE FUNCTION public.auditar_audiencia_prazo();
INSERT INTO public.audiencias_prazos(audiencia_id,prazo_id,criado_por)
SELECT a.id,t.id,a.criado_por FROM public.audiencias_detectadas a JOIN public.tarefas t ON t.id=a.tarefa_id
WHERE (upper(coalesce(t.tipo_registro,''))='PRAZO' OR upper(coalesce(t.tipo_tarefa,'')) LIKE 'PRAZO%') AND a.coordenacao_id IS NOT NULL AND a.coordenacao_id=t.coordenacao_id AND (t.processo_id IS NULL OR t.processo_id=a.processo_id)
ON CONFLICT DO NOTHING;
CREATE FUNCTION public.sincronizar_audiencia_prazos(p_audiencia_id uuid,p_prazo_ids uuid[]) RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$
DECLARE n integer;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Entre na sua conta.' USING ERRCODE='42501'; END IF;
 IF p_prazo_ids IS NULL THEN RAISE EXCEPTION 'Seleção de prazos inválida.'; END IF;
 UPDATE public.audiencias_detectadas SET updated_at=updated_at WHERE id=p_audiencia_id;
 GET DIAGNOSTICS n=ROW_COUNT;
 IF n<>1 THEN RAISE EXCEPTION 'Você não pode alterar os vínculos desta audiência.' USING ERRCODE='42501'; END IF;
 INSERT INTO public.audiencias_prazos(audiencia_id,prazo_id)
 SELECT p_audiencia_id,x FROM (SELECT DISTINCT unnest(p_prazo_ids) x) s
 WHERE NOT EXISTS(SELECT 1 FROM public.audiencias_prazos ap WHERE ap.audiencia_id=p_audiencia_id AND ap.prazo_id=x);
 DELETE FROM public.audiencias_prazos WHERE audiencia_id=p_audiencia_id AND NOT(prazo_id=ANY(p_prazo_ids));
END $$;
REVOKE ALL ON FUNCTION public.sincronizar_audiencia_prazos(uuid,uuid[]) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.sincronizar_audiencia_prazos(uuid,uuid[]) TO authenticated;
REVOKE ALL ON FUNCTION public.validar_audiencia_prazo(),public.auditar_audiencia_prazo() FROM PUBLIC,anon;
