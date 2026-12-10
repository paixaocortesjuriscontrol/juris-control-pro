create table if not exists public.backup_modelo_defesa_ficta_20261210 as
select t.id, t.modelo_tarefa_id from public.tarefas t join public.modelos_titulo_coordenacao m on m.id=t.modelo_tarefa_id
where m.titulo ilike 'defesa ficta' and m.tipo='tarefa' and t.tipo_registro='prazo' and t.titulo not ilike '%ficta%' and t.status::text='pendente';
alter table public.backup_modelo_defesa_ficta_20261210 enable row level security;
grant all on public.backup_modelo_defesa_ficta_20261210 to service_role;

update public.tarefas t set modelo_tarefa_id = d.id
from public.backup_modelo_defesa_ficta_20261210 b, public.modelos_titulo_coordenacao d
where b.id=t.id and d.coordenacao_id=t.coordenacao_id and d.ativo and d.tipo='prazo' and upper(trim(d.titulo))=upper(trim(t.titulo));

create or replace function public.ajustar_modelo_ao_mudar_tipo()
returns trigger language plpgsql set search_path=public as $$
declare v_tipo text; v_novo uuid; v_qtd int;
begin
  if new.modelo_tarefa_id is null or new.tipo_registro is not distinct from old.tipo_registro then return new; end if;
  select tipo into v_tipo from modelos_titulo_coordenacao where id=new.modelo_tarefa_id;
  if v_tipo is null or v_tipo = new.tipo_registro then return new; end if;
  select count(*), min(id::text)::uuid into v_qtd, v_novo from modelos_titulo_coordenacao
   where coordenacao_id=new.coordenacao_id and ativo and tipo=new.tipo_registro and upper(trim(titulo))=upper(trim(new.titulo));
  new.modelo_tarefa_id := case when v_qtd=1 then v_novo else null end;
  return new;
end $$;
drop trigger if exists trg_ajustar_modelo_ao_mudar_tipo on public.tarefas;
create trigger trg_ajustar_modelo_ao_mudar_tipo before update of tipo_registro, titulo on public.tarefas
for each row execute function public.ajustar_modelo_ao_mudar_tipo();