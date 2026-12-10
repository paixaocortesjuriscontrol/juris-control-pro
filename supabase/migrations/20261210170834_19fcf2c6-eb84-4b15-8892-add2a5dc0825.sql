ALTER TABLE public.pautas_tst DROP CONSTRAINT IF EXISTS pautas_tst_planilha_equipe_chk;
ALTER TABLE public.pautas_tst ADD CONSTRAINT pautas_tst_planilha_equipe_chk CHECK (planilha_equipe IN ('tatiana','priscila','geral'));

CREATE OR REPLACE FUNCTION public.validar_aba_planilha_pauta()
 RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $f$
BEGIN
  IF NEW.planilha_equipe = 'geral' THEN
    NEW.aba_planilha := 'pauta';
  ELSIF NEW.planilha_equipe = 'priscila' THEN
    IF NEW.aba_planilha IS NULL OR NEW.aba_planilha NOT IN ('prazos','memoriais','dados','controle') THEN NEW.aba_planilha := 'prazos'; END IF;
  ELSIF NEW.aba_planilha IS NULL OR NEW.aba_planilha NOT IN ('agenda','audiencias','dispensas') THEN
    NEW.aba_planilha := 'agenda';
  END IF;
  RETURN NEW;
END $f$;

CREATE OR REPLACE FUNCTION public.trg_pautas_tst_padrao()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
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
  IF TG_OP = 'INSERT' AND NEW.origem = 'djen_auto' AND NEW.planilha_equipe <> 'geral' THEN
    NEW.planilha_equipe := equipe_da_pauta(NEW.equipe, NEW.processo_numero);
    IF NEW.planilha_equipe = 'priscila' THEN NEW.aba_planilha := 'prazos'; END IF;
  END IF;
  RETURN NEW;
END $function$;

-- Cada pauta do DJEN de uma equipe também entra na planilha geral (Pautas de Julgamento TST).
CREATE OR REPLACE FUNCTION public.copiar_pauta_para_geral()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $f$
DECLARE j jsonb;
BEGIN
  IF NEW.origem = 'djen_auto' AND NEW.planilha_equipe <> 'geral' AND NOT EXISTS (
    SELECT 1 FROM pautas_tst t WHERE t.planilha_equipe = 'geral'
      AND regexp_replace(coalesce(t.processo_numero,''),'\D','','g') = regexp_replace(coalesce(NEW.processo_numero,''),'\D','','g')
      AND t.data_julgamento IS NOT DISTINCT FROM NEW.data_julgamento) THEN
    j := to_jsonb(NEW) - 'id' - 'created_at' - 'updated_at' - 'processo_digits';
    j := j || jsonb_build_object('planilha_equipe','geral','aba_planilha','pauta','cores_celulas','{}'::jsonb);
    INSERT INTO pautas_tst SELECT (jsonb_populate_record(NULL::pautas_tst, j || jsonb_build_object('id', gen_random_uuid(), 'created_at', now(), 'updated_at', now()))).*
      ON CONFLICT DO NOTHING;
  END IF;
  RETURN NULL;
END $f$;
DROP TRIGGER IF EXISTS trg_copiar_pauta_para_geral ON public.pautas_tst;
CREATE TRIGGER trg_copiar_pauta_para_geral AFTER INSERT ON public.pautas_tst FOR EACH ROW EXECUTE FUNCTION public.copiar_pauta_para_geral();