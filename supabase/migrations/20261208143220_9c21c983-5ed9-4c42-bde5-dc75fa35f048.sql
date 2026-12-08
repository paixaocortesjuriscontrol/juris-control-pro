DO $mig$
DECLARE d text; ord text;
BEGIN
  d := pg_get_functiondef('public.get_djen_publicacoes_unificadas(uuid,timestamp with time zone,timestamp with time zone,boolean,text,integer,integer,uuid,text,text,timestamp with time zone,timestamp with time zone,text,boolean,text)'::regprocedure);
  ord := $o$ORDER BY
      CASE WHEN p_ordem='captura_asc' THEN f.created_at END ASC NULLS LAST,
      CASE WHEN p_ordem='disp_desc' THEN f.data_disponibilizacao END DESC NULLS LAST,
      CASE WHEN p_ordem='disp_asc' THEN f.data_disponibilizacao END ASC NULLS LAST,
      CASE WHEN p_ordem='pub_desc' THEN f.data_publicacao END DESC NULLS LAST,
      CASE WHEN p_ordem='pub_asc' THEN f.data_publicacao END ASC NULLS LAST,
      CASE WHEN p_ordem='processo' THEN NULLIF(regexp_replace(COALESCE(f.processo_numero,''),'[^0-9]','','g'),'') END ASC NULLS LAST,
      f.created_at DESC, f.id$o$;
  IF position('ORDER BY f.created_at DESC' IN d) = 0 THEN RAISE EXCEPTION 'order not found'; END IF;
  d := replace(d, 'p_conteudo_query text DEFAULT NULL::text)', 'p_conteudo_query text DEFAULT NULL::text, p_ordem text DEFAULT ''captura_desc''::text)');
  d := replace(d, 'ORDER BY f.created_at DESC', ord);
  DROP FUNCTION public.get_djen_publicacoes_unificadas(uuid,timestamp with time zone,timestamp with time zone,boolean,text,integer,integer,uuid,text,text,timestamp with time zone,timestamp with time zone,text,boolean,text);
  EXECUTE d;
  EXECUTE 'GRANT EXECUTE ON FUNCTION public.get_djen_publicacoes_unificadas(uuid,timestamp with time zone,timestamp with time zone,boolean,text,integer,integer,uuid,text,text,timestamp with time zone,timestamp with time zone,text,boolean,text,text) TO authenticated, service_role';
END $mig$;