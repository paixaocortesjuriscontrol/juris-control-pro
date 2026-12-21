CREATE OR REPLACE FUNCTION public.resumo_comentarios_itens(_tipo text, _ids uuid[])
 RETURNS TABLE(ref uuid, ultimo timestamp with time zone, meu boolean, outros boolean, cobranca boolean)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE _uid uuid := auth.uid();
BEGIN
  IF _uid IS NULL THEN RETURN; END IF;
  IF _tipo = 'tarefa' THEN
    -- Confere a permissão só dos itens que têm comentário (antes conferia todos os ids).
    RETURN QUERY
    WITH com AS MATERIALIZED (
      SELECT DISTINCT c0.tarefa_id AS i FROM public.comentarios_tarefas c0 WHERE c0.tarefa_id = ANY(_ids)
    ), ok AS MATERIALIZED (
      SELECT com.i FROM com WHERE public.can_comment_tarefa(_uid, com.i)
    )
    SELECT c.tarefa_id, max(c.created_at), bool_or(c.autor_id = _uid), bool_or(c.autor_id IS DISTINCT FROM _uid), bool_or(coalesce(c.is_cobranca,false))
    FROM public.comentarios_tarefas c JOIN ok ON ok.i = c.tarefa_id
    GROUP BY c.tarefa_id, (c.created_at AT TIME ZONE 'America/Sao_Paulo')::date;
  ELSIF _tipo = 'audiencia' THEN
    RETURN QUERY
    WITH com AS MATERIALIZED (
      SELECT DISTINCT c0.audiencia_id AS i FROM public.comentarios_audiencias c0 WHERE c0.audiencia_id = ANY(_ids)
    ), ok AS MATERIALIZED (
      SELECT com.i FROM com WHERE public.can_comment_audiencia(_uid, com.i)
    )
    SELECT c.audiencia_id, max(c.created_at), bool_or(c.autor_id = _uid), bool_or(c.autor_id IS DISTINCT FROM _uid), bool_or(coalesce(c.is_cobranca,false))
    FROM public.comentarios_audiencias c JOIN ok ON ok.i = c.audiencia_id
    GROUP BY c.audiencia_id, (c.created_at AT TIME ZONE 'America/Sao_Paulo')::date;
  ELSIF _tipo = 'evento' THEN
    RETURN QUERY SELECT c.evento_id, max(c.created_at), bool_or(c.autor_id = _uid), bool_or(c.autor_id IS DISTINCT FROM _uid), bool_or(coalesce(c.is_cobranca,false))
    FROM public.comentarios_eventos c WHERE c.evento_id = ANY(_ids)
    GROUP BY c.evento_id, (c.created_at AT TIME ZONE 'America/Sao_Paulo')::date;
  END IF;
END $function$;