CREATE OR REPLACE FUNCTION public._ckt_exigir_coordenacao()
RETURNS void LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $fn$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.coordenacoes WHERE id = 'c0bfa925-6322-4fe0-abfe-2be1daa3235c') THEN
    RAISE EXCEPTION 'Coordenação Teste não encontrada: a comparação com o Kurier não pode ser calculada.';
  END IF;
END
$fn$;
REVOKE ALL ON FUNCTION public._ckt_exigir_coordenacao() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.atualizar_comparacao_kurier_teste_auto()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $fn$
DECLARE
  v_hoje date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
  v_de date;
BEGIN
  PERFORM public._ckt_exigir_coordenacao();
  SELECT min(x.d) INTO v_de FROM (
    SELECT g::date AS d FROM generate_series(v_hoje - 9, v_hoje, interval '1 day') g
    WHERE extract(isodow FROM g) < 6 ORDER BY g DESC LIMIT 5) x;
  PERFORM public.gerar_comparacao_kurier_teste(coalesce(v_de, v_hoje - 6), v_hoje, 'automatico');
END
$fn$;
REVOKE ALL ON FUNCTION public.atualizar_comparacao_kurier_teste_auto() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.atualizar_comparacao_kurier_teste_auto() TO service_role;

CREATE OR REPLACE FUNCTION public.atualizar_comparacao_kurier_teste(p_de date, p_ate date)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $fn$
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'Apenas administradores podem atualizar a comparação.' USING ERRCODE = '42501';
  END IF;
  IF p_de IS NULL OR p_ate IS NULL OR p_ate < p_de OR p_ate - p_de > 6 THEN
    RAISE EXCEPTION 'Informe um período de até 7 dias por atualização.';
  END IF;
  PERFORM public._ckt_exigir_coordenacao();
  RETURN public.gerar_comparacao_kurier_teste(p_de, p_ate, 'manual');
END
$fn$;
REVOKE ALL ON FUNCTION public.atualizar_comparacao_kurier_teste(date, date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.atualizar_comparacao_kurier_teste(date, date) TO authenticated, service_role;