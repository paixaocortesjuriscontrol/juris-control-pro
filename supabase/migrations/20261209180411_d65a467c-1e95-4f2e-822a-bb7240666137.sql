ALTER TABLE public.pautas_tst
  ADD COLUMN IF NOT EXISTS aba_planilha text NOT NULL DEFAULT 'agenda',
  ADD COLUMN IF NOT EXISTS data_publicacao date,
  ADD COLUMN IF NOT EXISTS data_fatal date,
  ADD COLUMN IF NOT EXISTS formulario text,
  ADD COLUMN IF NOT EXISTS providencias text,
  ADD COLUMN IF NOT EXISTS tema text,
  ADD COLUMN IF NOT EXISTS observacoes text,
  ADD COLUMN IF NOT EXISTS recolhimentos text,
  ADD COLUMN IF NOT EXISTS responsavel_planilha text,
  ADD COLUMN IF NOT EXISTS credenciado text,
  ADD COLUMN IF NOT EXISTS natureza text,
  ADD COLUMN IF NOT EXISTS situacao_planilha text,
  ADD COLUMN IF NOT EXISTS cores_celulas jsonb NOT NULL DEFAULT '{}'::jsonb;

CREATE OR REPLACE FUNCTION public.validar_aba_planilha_pauta()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.aba_planilha IS NULL OR NEW.aba_planilha NOT IN ('agenda','audiencias','dispensas') THEN
    NEW.aba_planilha := 'agenda';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_validar_aba_planilha_pauta ON public.pautas_tst;
CREATE TRIGGER trg_validar_aba_planilha_pauta BEFORE INSERT OR UPDATE OF aba_planilha ON public.pautas_tst
FOR EACH ROW EXECUTE FUNCTION public.validar_aba_planilha_pauta();
CREATE INDEX IF NOT EXISTS idx_pautas_tst_aba_planilha ON public.pautas_tst (aba_planilha);