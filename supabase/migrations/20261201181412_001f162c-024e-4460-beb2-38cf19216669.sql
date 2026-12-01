ALTER TABLE public.coordenacoes ADD COLUMN IF NOT EXISTS cores_situacoes jsonb NOT NULL DEFAULT '{}'::jsonb;

CREATE OR REPLACE FUNCTION public.salvar_cores_situacoes(_coord uuid, _cores jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
declare v jsonb;
begin
  if not public._pode_gerir_coordenacao(_coord) then
    raise exception 'Sem permissão para alterar as cores desta coordenação';
  end if;
  if jsonb_typeof(coalesce(_cores,'{}'::jsonb)) <> 'object' then raise exception 'Formato inválido'; end if;
  update coordenacoes set cores_situacoes = coalesce(_cores,'{}'::jsonb) where id = _coord returning cores_situacoes into v;
  if v is null then raise exception 'Coordenação não encontrada'; end if;
  return v;
end $$;
REVOKE EXECUTE ON FUNCTION public.salvar_cores_situacoes(uuid, jsonb) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.salvar_cores_situacoes(uuid, jsonb) TO authenticated;