CREATE OR REPLACE FUNCTION public.validar_audiencia_prazo() RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$
DECLARE a public.audiencias_detectadas; t public.tarefas; n integer;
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
 SELECT * INTO t FROM public.tarefas WHERE id=NEW.prazo_id FOR SHARE;
 IF a.id IS NULL OR t.id IS NULL THEN RAISE EXCEPTION 'Audiência ou prazo não disponível.'; END IF;
 IF upper(coalesce(t.tipo_registro,''))<>'PRAZO' AND upper(coalesce(t.tipo_tarefa,'')) NOT LIKE 'PRAZO%' THEN RAISE EXCEPTION 'Selecione uma atividade do tipo prazo.'; END IF;
 IF a.coordenacao_id IS NULL OR a.coordenacao_id IS DISTINCT FROM t.coordenacao_id THEN RAISE EXCEPTION 'O prazo deve pertencer à mesma coordenação da audiência.'; END IF;
 IF t.processo_id IS NOT NULL AND t.processo_id IS DISTINCT FROM a.processo_id THEN RAISE EXCEPTION 'O prazo pertence a outro processo.'; END IF;
 NEW.criado_por=coalesce(auth.uid(),NEW.criado_por); NEW.updated_at=now(); RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.validar_audiencia_prazo() FROM PUBLIC,anon;
