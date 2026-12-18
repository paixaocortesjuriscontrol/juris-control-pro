CREATE OR REPLACE FUNCTION public.proteger_modo_ia_acompanhamento()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
begin
  if auth.uid() is not null
     and not public._pode_gerir_coordenacao(new.id)
     and new.coordenador_id is distinct from auth.uid() then
    raise exception 'Somente coordenadores desta coordenação e administradores alteram o resumo com IA';
  end if;
  new.acompanhamento_ia_alterado_por := auth.uid();
  new.acompanhamento_ia_alterado_em := now();
  return new;
end $$;

CREATE OR REPLACE FUNCTION public.salvar_modo_ia_acompanhamento(_coord uuid, _modo text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
declare v text;
begin
  if not public._pode_gerir_coordenacao(_coord)
     and not exists (select 1 from coordenacoes c where c.id = _coord and c.coordenador_id = auth.uid()) then
    raise exception 'Somente coordenadores desta coordenação e administradores alteram o resumo com IA';
  end if;
  if _modo not in ('por_processo', 'todos') then raise exception 'Opção inválida'; end if;
  update coordenacoes set acompanhamento_ia_modo = _modo where id = _coord returning acompanhamento_ia_modo into v;
  if v is null then raise exception 'Coordenação não encontrada'; end if;
  return v;
end $$;

REVOKE ALL ON FUNCTION public.proteger_modo_ia_acompanhamento() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.salvar_modo_ia_acompanhamento(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.salvar_modo_ia_acompanhamento(uuid, text) TO authenticated, service_role;