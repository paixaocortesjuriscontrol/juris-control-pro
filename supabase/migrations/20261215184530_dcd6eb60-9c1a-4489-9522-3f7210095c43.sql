CREATE OR REPLACE FUNCTION public.criar_busca_djen_segredo_justica()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_coord constant uuid := 'b0f690ad-68da-43d7-af5f-9adafeab3fd5';
  v_dig text;
  v_autor uuid;
BEGIN
  IF NEW.segredo_justica IS NOT TRUE THEN
    RETURN NEW;
  END IF;

  v_dig := regexp_replace(coalesce(NEW.processo, ''), '\D', '', 'g');
  IF length(v_dig) <> 20 THEN
    RETURN NEW;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.coordenacoes c WHERE c.id = v_coord) THEN
    RETURN NEW;
  END IF;

  -- Evita duas buscas iguais quando o mesmo processo é marcado em paralelo.
  PERFORM pg_advisory_xact_lock(hashtext('busca_djen_segredo:' || v_dig));

  IF EXISTS (
    SELECT 1 FROM public.monitoramentos_djen m
    WHERE m.tipo = 'processo'
      AND m.coordenacao_id = v_coord
      AND regexp_replace(m.termo_busca, '\D', '', 'g') = v_dig
  ) THEN
    RETURN NEW;
  END IF;

  v_autor := auth.uid();
  IF v_autor IS NULL THEN
    SELECT c.coordenador_id INTO v_autor FROM public.coordenacoes c WHERE c.id = v_coord;
  END IF;
  IF v_autor IS NULL THEN
    SELECT m.usuario_id INTO v_autor
    FROM public.membros_coordenacao m
    WHERE m.coordenacao_id = v_coord
    ORDER BY m.usuario_id
    LIMIT 1;
  END IF;
  IF v_autor IS NULL THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.monitoramentos_djen
    (tipo, termo_busca, tribunais, coordenacao_id, criado_por, ativo, descricao)
  VALUES (
    'processo',
    substr(v_dig, 1, 7) || '-' || substr(v_dig, 8, 2) || '.' || substr(v_dig, 10, 4) || '.' ||
      substr(v_dig, 14, 1) || '.' || substr(v_dig, 15, 2) || '.' || substr(v_dig, 17, 4),
    ARRAY['TST'],
    v_coord,
    v_autor,
    true,
    'SEGREDO DE JUSTIÇA'
  );

  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION public.criar_busca_djen_segredo_justica() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_busca_djen_segredo_justica ON public.dados_benner;
CREATE TRIGGER trg_busca_djen_segredo_justica
AFTER INSERT OR UPDATE OF segredo_justica, processo ON public.dados_benner
FOR EACH ROW
WHEN (NEW.segredo_justica IS TRUE)
EXECUTE FUNCTION public.criar_busca_djen_segredo_justica();