CREATE OR REPLACE FUNCTION public.copiar_pauta_para_geral()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $f$
DECLARE j jsonb; cols text;
BEGIN
  IF NEW.origem = 'djen_auto' AND NEW.planilha_equipe <> 'geral' AND NOT EXISTS (
    SELECT 1 FROM pautas_tst t WHERE t.planilha_equipe = 'geral'
      AND t.processo_digits = NEW.processo_digits
      AND t.data_julgamento IS NOT DISTINCT FROM NEW.data_julgamento) THEN
    j := to_jsonb(NEW) || jsonb_build_object('id', gen_random_uuid(), 'created_at', now(), 'updated_at', now(),
           'planilha_equipe','geral','aba_planilha','pauta','cores_celulas','{}'::jsonb);
    SELECT string_agg(quote_ident(column_name), ',' ORDER BY ordinal_position) INTO cols
      FROM information_schema.columns WHERE table_schema='public' AND table_name='pautas_tst' AND is_generated='NEVER';
    EXECUTE format('INSERT INTO pautas_tst (%s) SELECT %s FROM jsonb_populate_record(NULL::pautas_tst, $1)', cols, cols) USING j;
  END IF;
  RETURN NULL;
END $f$;
REVOKE EXECUTE ON FUNCTION public.copiar_pauta_para_geral() FROM PUBLIC, anon, authenticated;