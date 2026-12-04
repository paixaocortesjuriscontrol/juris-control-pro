CREATE OR REPLACE FUNCTION public.listar_coordenacoes_basico()
RETURNS TABLE(id uuid, nome text, area text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT c.id, c.nome::text, c.area::text FROM public.coordenacoes c
  WHERE auth.uid() IS NOT NULL ORDER BY c.nome
$$;
CREATE OR REPLACE FUNCTION public.listar_membros_basico()
RETURNS TABLE(coordenacao_id uuid, coordenacao_nome text, usuario_id uuid, nome text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT m.coordenacao_id, c.nome::text, m.usuario_id, p.nome::text
  FROM public.membros_coordenacao m
  JOIN public.coordenacoes c ON c.id = m.coordenacao_id
  LEFT JOIN public.profiles p ON p.id = m.usuario_id
  WHERE auth.uid() IS NOT NULL
$$;
REVOKE EXECUTE ON FUNCTION public.listar_coordenacoes_basico() FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.listar_membros_basico() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.listar_coordenacoes_basico() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.listar_membros_basico() TO authenticated, service_role;