CREATE OR REPLACE FUNCTION public.lembretes_audiencia_devidos(p_limite integer DEFAULT 50, p_atraso_max_min integer DEFAULT 30)
RETURNS TABLE (
  id uuid, audiencia_id uuid, minutos_antes integer,
  processo_numero text, data_audiencia timestamptz, hora_brasilia text, hora text,
  tipo_audiencia text, cliente text, comarca text, status text, criado_por uuid, coordenacao_id uuid
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT l.id, l.audiencia_id, l.minutos_antes,
         a.processo_numero::text, a.data_audiencia, a.hora_brasilia::text, a.hora::text,
         a.tipo_audiencia::text, a.cliente::text, a.comarca::text, a.status::text, a.criado_por, a.coordenacao_id
  FROM public.lembretes_audiencia l
  JOIN public.audiencias_detectadas a ON a.id = l.audiencia_id
  WHERE l.enviado = false
    AND a.lembrete_dias IS NULL
    AND a.status IN ('pendente', 'confirmado')
    AND a.data_audiencia > now()
    AND a.data_audiencia - make_interval(mins => l.minutos_antes) <= now()
    AND a.data_audiencia - make_interval(mins => l.minutos_antes) >= now() - make_interval(mins => greatest(p_atraso_max_min, 0))
  ORDER BY a.data_audiencia - make_interval(mins => l.minutos_antes), l.id
  LIMIT least(greatest(p_limite, 1), 200);
$function$;

-- Encerra sem enviar (enviado = true, enviado_em nulo) o que não deve mais sair.
CREATE OR REPLACE FUNCTION public.encerrar_lembretes_audiencia_vencidos(p_atraso_max_min integer DEFAULT 30)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_total integer;
BEGIN
  UPDATE public.lembretes_audiencia l
  SET enviado = true, enviado_em = NULL
  FROM public.audiencias_detectadas a
  WHERE a.id = l.audiencia_id
    AND l.enviado = false
    AND (
      a.data_audiencia <= now()
      OR a.status NOT IN ('pendente', 'confirmado')
      OR a.data_audiencia - make_interval(mins => l.minutos_antes) < now() - make_interval(mins => greatest(p_atraso_max_min, 0))
    );
  GET DIAGNOSTICS v_total = ROW_COUNT;
  RETURN v_total;
END;
$function$;

REVOKE ALL ON FUNCTION public.lembretes_audiencia_devidos(integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.lembretes_audiencia_devidos(integer, integer) TO service_role;
REVOKE ALL ON FUNCTION public.encerrar_lembretes_audiencia_vencidos(integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.encerrar_lembretes_audiencia_vencidos(integer) TO service_role;

CREATE OR REPLACE FUNCTION public.teste_geral_sistema_banco()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_cron jsonb;
  v_src text;
  v_fila bigint;
  v_lembretes bigint;
BEGIN
  SELECT jsonb_build_object(
    'total', count(*),
    'falhas', count(*) FILTER (WHERE d.status = 'failed'),
    'rotinas_com_falha', coalesce(jsonb_agg(DISTINCT j.jobname) FILTER (WHERE d.status = 'failed'), '[]'::jsonb)
  ) INTO v_cron
  FROM cron.job_run_details d JOIN cron.job j USING (jobid)
  WHERE d.start_time > now() - interval '24 hours';

  SELECT regexp_replace(p.prosrc, '--[^\n]*', '', 'g') INTO v_src
  FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public' AND p.proname = 'handle_new_user';

  SELECT count(*) INTO v_fila FROM public.notificacoes_fila
  WHERE processado = false AND created_at < now() - interval '1 hour';

  -- Lembretes de audiência válida cujo horário de envio caiu nas últimas 24 horas e não saíram:
  -- ainda pendentes com mais de 5 minutos de atraso, ou encerrados sem envio (enviado_em nulo).
  SELECT count(*) INTO v_lembretes
  FROM public.lembretes_audiencia l JOIN public.audiencias_detectadas a ON a.id = l.audiencia_id
  WHERE a.lembrete_dias IS NULL
    AND a.status IN ('pendente', 'confirmado')
    AND a.data_audiencia - make_interval(mins => l.minutos_antes) BETWEEN now() - interval '24 hours' AND now() - interval '5 minutes'
    AND l.created_at < a.data_audiencia - make_interval(mins => l.minutos_antes)
    AND (l.enviado = false OR l.enviado_em IS NULL);

  RETURN jsonb_build_object(
    'cron', v_cron,
    'conta_nova_inativa', coalesce(v_src ~* 'NEW\.email,\s*false', false),
    'conta_nova_sem_perfil', coalesce(v_src !~* 'user_roles', false),
    'avisos_parados', v_fila,
    'lembretes_parados', v_lembretes
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.teste_geral_sistema_banco() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.teste_geral_sistema_banco() TO service_role;