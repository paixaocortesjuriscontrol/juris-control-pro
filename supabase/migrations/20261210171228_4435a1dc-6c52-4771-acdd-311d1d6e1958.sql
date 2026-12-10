DO $$
DECLARE d text;
BEGIN
  SELECT pg_get_functiondef('public.gerar_pautas_tst_auto(integer)'::regprocedure) INTO d;
  d := replace(d, 'WHERE t.processo_digits = dig AND t.data_julgamento = d)', 'WHERE t.processo_digits = dig AND t.data_julgamento = d AND t.planilha_equipe <> ''geral'')');
  IF position('planilha_equipe <> ''geral''' in d) = 0 THEN RAISE EXCEPTION 'trecho não encontrado'; END IF;
  EXECUTE d;
END $$;