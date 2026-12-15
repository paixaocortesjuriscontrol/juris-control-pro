CREATE OR REPLACE FUNCTION public.tribunal_padrao_busca_djen_renata()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.coordenacao_id = 'b0f690ad-68da-43d7-af5f-9adafeab3fd5'::uuid
     AND coalesce(cardinality(NEW.tribunais), 0) = 0 THEN
    NEW.tribunais := ARRAY['TST'];
  END IF;
  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS trg_tribunal_padrao_busca_djen_renata ON public.monitoramentos_djen;
CREATE TRIGGER trg_tribunal_padrao_busca_djen_renata
BEFORE INSERT OR UPDATE ON public.monitoramentos_djen
FOR EACH ROW
EXECUTE FUNCTION public.tribunal_padrao_busca_djen_renata();