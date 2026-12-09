CREATE OR REPLACE FUNCTION public.equipe_da_pauta(p_equipe text, p_numero text)
RETURNS text LANGUAGE plpgsql IMMUTABLE SET search_path TO 'public' AS $$
DECLARE e text; d text; trt int;
BEGIN
  e := upper(translate(coalesce(p_equipe,''), 'áàâãéêíóôõúçÁÀÂÃÉÊÍÓÔÕÚÇ', 'aaaaeeioooucAAAAEEIOOOUC'));
  IF e ~ 'TERCEIROS' OR e ~ 'COLIGADAS' OR e ~ 'ACORDO' THEN RETURN 'tatiana'; END IF;
  IF e ~ 'CORPORATIV' OR e ~ 'COMPLEMENTA' OR e ~ 'APOSENTADORIA' THEN RETURN 'priscila'; END IF;
  d := regexp_replace(coalesce(p_numero,''), '\D', '', 'g');
  IF length(d) = 20 THEN
    trt := substr(d, 15, 2)::int;
    IF trt IN (1,2,3,15,17) THEN RETURN 'tatiana'; END IF;
    RETURN 'priscila';
  END IF;
  IF e ~ 'SUDESTE' THEN RETURN 'tatiana'; END IF;
  IF e ~ 'NOROESTE' THEN RETURN 'priscila'; END IF;
  RETURN 'tatiana';
END $$;

CREATE OR REPLACE FUNCTION public.trg_pautas_tst_padrao()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE pj jsonb; adv text; dp date;
BEGIN
  IF NEW.relator IS NOT NULL AND NEW.relator !~* '^sem informa' THEN
    NEW.relator := pauta_relator_padrao(NEW.relator);
  END IF;
  IF coalesce(NEW.advogado_interno,'') <> '' AND EXISTS (
       SELECT 1 FROM profiles pr WHERE coalesce(pr.nome,'') <> ''
         AND position(upper(pr.nome) in upper(NEW.advogado_interno)) > 0) THEN
    NEW.advogado_interno := NULL;
  END IF;
  IF coalesce(NEW.advogado_interno,'') = '' AND NEW.dados_benner_id IS NOT NULL THEN
    SELECT nullif(upper(array_to_string(advogados_internos, ', ')), '') INTO adv FROM dados_benner WHERE id = NEW.dados_benner_id;
    NEW.advogado_interno := adv;
  END IF;
  IF coalesce(NEW.parte_recorrente,'') = '' AND NEW.publicacao_djen_id IS NOT NULL THEN
    SELECT partes_json::jsonb INTO pj FROM publicacoes_djen WHERE id = NEW.publicacao_djen_id;
    IF pj IS NOT NULL THEN NEW.parte_recorrente := nullif(pauta_partes_polo(pj,'A'),''); END IF;
  END IF;
  IF NEW.data_publicacao IS NULL AND NEW.publicacao_djen_id IS NOT NULL THEN
    SELECT (coalesce(data_publicacao, data_disponibilizacao) AT TIME ZONE 'America/Sao_Paulo')::date
      INTO dp FROM publicacoes_djen WHERE id = NEW.publicacao_djen_id;
    NEW.data_publicacao := dp;
  END IF;
  IF TG_OP = 'INSERT' AND NEW.origem = 'djen_auto' THEN
    NEW.planilha_equipe := equipe_da_pauta(NEW.equipe, NEW.processo_numero);
    IF NEW.planilha_equipe = 'priscila' THEN NEW.aba_planilha := 'prazos'; END IF;
  END IF;
  RETURN NEW;
END $function$;