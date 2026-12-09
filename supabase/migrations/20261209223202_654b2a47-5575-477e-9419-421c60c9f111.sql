ALTER TABLE public.pautas_tst
  ADD COLUMN IF NOT EXISTS planilha_equipe text NOT NULL DEFAULT 'tatiana',
  ADD COLUMN IF NOT EXISTS observacoes3 text,
  ADD COLUMN IF NOT EXISTS observacoes4 text;
ALTER TABLE public.pautas_tst DROP CONSTRAINT IF EXISTS pautas_tst_planilha_equipe_chk;
ALTER TABLE public.pautas_tst ADD CONSTRAINT pautas_tst_planilha_equipe_chk CHECK (planilha_equipe IN ('tatiana','priscila'));
CREATE INDEX IF NOT EXISTS idx_pautas_tst_planilha_equipe ON public.pautas_tst (planilha_equipe, aba_planilha, data_publicacao);
CREATE OR REPLACE FUNCTION public.validar_aba_planilha_pauta()
 RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.planilha_equipe = 'priscila' THEN
    IF NEW.aba_planilha IS NULL OR NEW.aba_planilha NOT IN ('prazos','memoriais','dados','controle') THEN
      NEW.aba_planilha := 'prazos';
    END IF;
  ELSIF NEW.aba_planilha IS NULL OR NEW.aba_planilha NOT IN ('agenda','audiencias','dispensas') THEN
    NEW.aba_planilha := 'agenda';
  END IF;
  RETURN NEW;
END $function$;
DROP TRIGGER IF EXISTS trg_validar_aba_planilha_pauta ON public.pautas_tst;
CREATE TRIGGER trg_validar_aba_planilha_pauta BEFORE INSERT OR UPDATE OF aba_planilha, planilha_equipe ON public.pautas_tst FOR EACH ROW EXECUTE FUNCTION public.validar_aba_planilha_pauta();