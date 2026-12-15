CREATE OR REPLACE FUNCTION public.pautas_reverificar_benner(_dias_atras integer DEFAULT 15)
 RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE r record; n int := 0;
BEGIN
  -- Só pautas encontradas pelo sistema: as linhas das planilhas das equipes (dezenas de milhares)
  -- faziam a rotina estourar o tempo e desfazer todas as pautas novas.
  FOR r IN SELECT id FROM pautas_tst
    WHERE origem = 'djen_auto'
      AND (data_julgamento IS NULL OR data_julgamento >= current_date - _dias_atras)
  LOOP PERFORM pauta_preencher_de_benner(r.id); n := n + 1; END LOOP;
  RETURN n;
END $function$;