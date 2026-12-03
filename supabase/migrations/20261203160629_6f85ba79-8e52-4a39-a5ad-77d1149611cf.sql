create or replace function public.validar_datas_item()
returns trigger language plpgsql set search_path = public as $$
declare
  campos text[] := TG_ARGV;
  c text; v_new text; v_old text; ano int; rotulo text;
begin
  foreach c in array campos loop
    execute format('select ($1).%I::text', c) into v_new using NEW;
    if TG_OP = 'UPDATE' then
      execute format('select ($1).%I::text', c) into v_old using OLD;
      if v_new is not distinct from v_old then continue; end if;
    end if;
    if v_new is null then continue; end if;
    execute format('select extract(year from ($1).%I)::int', c) into ano using NEW;
    if ano < 2000 or ano > 2100 then
      rotulo := case c when 'data_audiencia' then 'Data da audiência' when 'data_inicio' then 'Data de início'
        when 'data_fim' then 'Data de término' when 'data_vencimento' then 'Data de vencimento'
        when 'data_fatal' then 'Data fatal' when 'data_prevista' then 'Data prevista'
        when 'data_base' then 'Data base' when 'recorrencia_fim' then 'Fim da recorrência'
        when 'recorrencia_ate' then 'Fim da recorrência' else c end;
      raise exception 'Data inválida em "%": ano % fora do permitido (2000 a 2100). Confira o ano digitado.', rotulo, ano
        using errcode = '22008';
    end if;
  end loop;
  return NEW;
end $$;

create trigger trg_validar_datas_tarefas before insert or update on public.tarefas
  for each row execute function public.validar_datas_item('data_vencimento','data_fatal','data_prevista','data_base','recorrencia_fim');
create trigger trg_validar_datas_eventos before insert or update on public.eventos_agenda
  for each row execute function public.validar_datas_item('data_inicio','data_fim','recorrencia_fim','recorrencia_ate');
create trigger trg_validar_datas_audiencias before insert or update on public.audiencias_detectadas
  for each row execute function public.validar_datas_item('data_audiencia');
create trigger trg_validar_datas_parcelas before insert or update on public.parcelas_evento
  for each row execute function public.validar_datas_item('data_vencimento');

create or replace function public.validar_fim_evento()
returns trigger language plpgsql set search_path = public as $$
begin
  if NEW.data_fim is not null and NEW.data_inicio is not null and NEW.data_fim < NEW.data_inicio
     and (TG_OP='INSERT' or NEW.data_fim is distinct from OLD.data_fim or NEW.data_inicio is distinct from OLD.data_inicio) then
    raise exception 'Data de término anterior à data de início.' using errcode='22008';
  end if;
  return NEW;
end $$;
create trigger trg_validar_fim_evento before insert or update on public.eventos_agenda
  for each row execute function public.validar_fim_evento();