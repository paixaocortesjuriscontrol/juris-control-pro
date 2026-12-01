CREATE INDEX IF NOT EXISTS idx_notificacoes_usuario_created ON public.notificacoes (usuario_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_acomp_esp_eventos_nao_lidos ON public.acompanhamento_especial_eventos (processo_id) WHERE lido_em IS NULL;

CREATE OR REPLACE FUNCTION public.get_monitoramento_counts()
 RETURNS TABLE(movimentacoes bigint, divergencias bigint)
 LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare v_uid uuid := auth.uid(); v_coords uuid[];
begin
  if v_uid is null then return query select 0::bigint, 0::bigint; return; end if;
  if public.has_role(v_uid, 'admin') then
    return query
      select (select count(*) from acompanhamento_especial_eventos e where e.lido_em is null
               and not exists (select 1 from acompanhamento_especial_leituras l where l.evento_id=e.id and l.user_id=v_uid)),
             (select count(*) from acompanhamento_especial_divergencias where resolvido_em is null);
    return;
  end if;
  select array_agg(distinct x) into v_coords from (
    select coordenacao_id x from membros_coordenacao where usuario_id = v_uid
    union select c.id from coordenacoes c where c.coordenador_id = v_uid) s;
  v_coords := coalesce(v_coords, '{}');
  return query
  select
    (select count(*) from acompanhamento_especial_eventos e
      where e.lido_em is null
        and not exists (select 1 from acompanhamento_especial_leituras l where l.evento_id=e.id and l.user_id=v_uid)
        and (exists (select 1 from processos_responsaveis pr where pr.usuario_id=v_uid and pr.ativo and pr.processo_id=e.processo_id)
          or exists (select 1 from processos p where p.id=e.processo_id and p.acompanhamento_especial and p.coordenacao_id = any(v_coords))
          or exists (select 1 from processos_coordenacoes_responsaveis pcr where pcr.processo_id=e.processo_id and pcr.coordenacao_id = any(v_coords)))),
    (select count(*) from acompanhamento_especial_divergencias d
      where d.resolvido_em is null
        and (exists (select 1 from processos_responsaveis pr where pr.usuario_id=v_uid and pr.ativo and pr.processo_id=d.processo_id)
          or exists (select 1 from processos p where p.id=d.processo_id and p.acompanhamento_especial and p.coordenacao_id = any(v_coords))
          or exists (select 1 from processos_coordenacoes_responsaveis pcr where pcr.processo_id=d.processo_id and pcr.coordenacao_id = any(v_coords))));
end; $function$;