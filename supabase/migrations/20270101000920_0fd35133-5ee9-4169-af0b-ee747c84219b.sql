ALTER TABLE public.lembretes_audiencia ADD COLUMN IF NOT EXISTS motivo_sem_envio text;
COMMENT ON COLUMN public.lembretes_audiencia.motivo_sem_envio IS 'Motivo do encerramento sem envio; preferencia indica bloqueio esperado pelos canais ou horários individuais.';
CREATE OR REPLACE FUNCTION public.teste_geral_sistema_banco() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $function$
DECLARE v_cron jsonb; v_src text; v_fila bigint; v_lembretes bigint;
BEGIN
SELECT jsonb_build_object('total',count(*),'falhas',count(*) FILTER(WHERE d.status='failed'),'rotinas_com_falha',coalesce(jsonb_agg(DISTINCT j.jobname) FILTER(WHERE d.status='failed'),'[]'::jsonb)) INTO v_cron FROM cron.job_run_details d JOIN cron.job j USING(jobid) WHERE d.start_time>now()-interval '24 hours';
SELECT regexp_replace(p.prosrc,'--[^\n]*','','g') INTO v_src FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.proname='handle_new_user';
SELECT count(*) INTO v_fila FROM public.notificacoes_fila WHERE processado=false AND created_at<now()-interval '1 hour';
SELECT count(*) INTO v_lembretes FROM public.lembretes_audiencia l JOIN public.audiencias_detectadas a ON a.id=l.audiencia_id WHERE a.lembrete_dias IS NULL AND a.status IN('pendente','confirmado') AND a.data_audiencia-make_interval(mins=>l.minutos_antes) BETWEEN now()-interval '24 hours' AND now()-interval '5 minutes' AND l.created_at<a.data_audiencia-make_interval(mins=>l.minutos_antes) AND (l.enviado=false OR l.enviado_em IS NULL) AND l.motivo_sem_envio IS DISTINCT FROM 'preferencia';
RETURN jsonb_build_object('cron',v_cron,'conta_nova_inativa',coalesce(v_src ~* 'NEW\.email,\s*false',false),'conta_nova_sem_perfil',coalesce(v_src !~* 'user_roles',false),'avisos_parados',v_fila,'lembretes_parados',v_lembretes);
END;
$function$;
REVOKE ALL ON FUNCTION public.teste_geral_sistema_banco() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.teste_geral_sistema_banco() TO service_role;