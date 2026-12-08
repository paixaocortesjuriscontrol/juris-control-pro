CREATE INDEX IF NOT EXISTS idx_processos_numero_digitos ON public.processos ((regexp_replace(coalesce(numero,''), '\D', '', 'g')));

CREATE OR REPLACE FUNCTION public.vincular_audiencia_processo_por_numero()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _d text; _ids uuid[];
BEGIN
  IF NEW.processo_id IS NULL AND NEW.processo_numero IS NOT NULL THEN
    _d := regexp_replace(NEW.processo_numero, '\D', '', 'g');
    IF length(_d) = 20 THEN
      SELECT array_agg(id) INTO _ids FROM (
        SELECT id FROM public.processos WHERE regexp_replace(coalesce(numero,''), '\D', '', 'g') = _d LIMIT 2) s;
      IF array_length(_ids, 1) = 1 THEN NEW.processo_id := _ids[1]; END IF;
    END IF;
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.vincular_audiencia_processo_por_numero() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_vincular_audiencia_processo_numero ON public.audiencias_detectadas;
CREATE TRIGGER trg_vincular_audiencia_processo_numero
BEFORE INSERT OR UPDATE OF processo_numero, processo_id ON public.audiencias_detectadas
FOR EACH ROW EXECUTE FUNCTION public.vincular_audiencia_processo_por_numero();

CREATE TABLE IF NOT EXISTS public.backup_vinculo_processo_numero_20261208 (
  tabela text NOT NULL, registro_id uuid NOT NULL, processo_id_antigo uuid, processo_id_novo uuid, criado_em timestamptz NOT NULL DEFAULT now());
GRANT ALL ON public.backup_vinculo_processo_numero_20261208 TO service_role;
ALTER TABLE public.backup_vinculo_processo_numero_20261208 ENABLE ROW LEVEL SECURITY;