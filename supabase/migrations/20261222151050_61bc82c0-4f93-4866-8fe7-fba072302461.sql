CREATE SCHEMA IF NOT EXISTS app_private;
REVOKE ALL ON SCHEMA app_private FROM PUBLIC,anon; GRANT USAGE ON SCHEMA app_private TO authenticated,service_role;
ALTER FUNCTION public.calcular_data_lembrete(date,integer,boolean,uuid) SET SCHEMA app_private;
REVOKE ALL ON FUNCTION app_private.calcular_data_lembrete(date,integer,boolean,uuid) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION app_private.calcular_data_lembrete(date,integer,boolean,uuid) TO authenticated,service_role;
CREATE OR REPLACE FUNCTION public.calcular_data_lembrete(p_data date,p_dias integer,p_uteis boolean,p_coordenacao uuid) RETURNS date LANGUAGE sql STABLE SECURITY INVOKER SET search_path=public AS $$ SELECT app_private.calcular_data_lembrete(p_data,p_dias,p_uteis,p_coordenacao) $$;
REVOKE ALL ON FUNCTION public.calcular_data_lembrete(date,integer,boolean,uuid) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.calcular_data_lembrete(date,integer,boolean,uuid) TO authenticated,service_role;
REVOKE ALL ON FUNCTION public.validar_lembrete_atividade() FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public._calcular_data_lembrete_interno(date,integer,boolean,uuid) FROM PUBLIC,anon,authenticated;