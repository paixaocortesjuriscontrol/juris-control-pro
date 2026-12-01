DO $$
DECLARE d text; f regprocedure;
BEGIN
  FOREACH f IN ARRAY ARRAY['public.buscar_processos_global(text,integer)'::regprocedure,
    (SELECT oid::regprocedure FROM pg_proc WHERE proname='get_processos_paginados' AND pronamespace='public'::regnamespace)] LOOP
    d := pg_get_functiondef(f);
    d := replace(d, 'p.polo_ativo ILIKE', 'p.substituido_nome ILIKE ' || CASE WHEN f::text LIKE '%global%' THEN '''%'' || b.texto || ''%''' ELSE 'v_q' END || ' OR p.polo_ativo ILIKE');
    d := replace(d, 'p.polo_ativo, p.polo_passivo', 'CASE WHEN p.substituido_nome IS NOT NULL THEN coalesce(p.polo_ativo, ''SINDICATO'') || '' (substituído: '' || p.substituido_nome || '')'' ELSE p.polo_ativo END AS polo_ativo, p.polo_passivo');
    EXECUTE d;
  END LOOP;
END $$;
CREATE INDEX IF NOT EXISTS idx_processos_substituido_trgm ON public.processos USING gin (substituido_nome gin_trgm_ops) WHERE substituido_nome IS NOT NULL;