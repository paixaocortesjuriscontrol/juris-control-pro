alter table public.audiencias_detectadas disable trigger trg_validar_datas_audiencias;
update public.audiencias_detectadas a set data_audiencia = b.data_audiencia
from public.backup_audiencia_ano_22027_20261203 b
where a.id = b.id and b.id in ('a0580fda-bdf6-415c-9018-0ed382164025','7dbd45b0-2b91-433b-aaa7-8aaafbed10d3','108c1974-6d07-4559-8523-15eefdfed70f','f0a75bf9-f6a4-4408-84b1-6ce0a8a8751b');
alter table public.audiencias_detectadas enable trigger trg_validar_datas_audiencias;