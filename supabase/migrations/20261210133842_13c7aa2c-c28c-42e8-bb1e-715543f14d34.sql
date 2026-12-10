create table public.backup_etiqueta_acao1968_20261210 as select i.*, now() as feito_em from public.etiquetas_itens i where i.etiqueta_id='53dea100-eda7-4437-893a-8d9bb3516cc9';
grant all on public.backup_etiqueta_acao1968_20261210 to service_role;
alter table public.backup_etiqueta_acao1968_20261210 enable row level security;
delete from public.etiquetas_itens where etiqueta_id='53dea100-eda7-4437-893a-8d9bb3516cc9' and created_at >= '2026-12-09 17:00+00' and created_at < '2026-12-09 18:00+00';
update public.etiquetas set cliente_id = null where id='53dea100-eda7-4437-893a-8d9bb3516cc9';