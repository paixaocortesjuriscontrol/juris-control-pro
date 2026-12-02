CREATE TABLE public.backup_juntei_procuracao_renata_20261202 AS
SELECT t.id, t.titulo, t.status, t.updated_at, t.data_vencimento, now() AS backup_em
FROM public.tarefas t JOIN public.coordenacoes c ON c.id=t.coordenacao_id
WHERE c.nome ILIKE '%renata oficial%' AND t.origem='planilha_santander_2026'
  AND t.data_vencimento >= '2026-12-01' AND t.data_vencimento < '2027-01-01'
  AND t.status IN ('pendente','atrasado');
GRANT ALL ON public.backup_juntei_procuracao_renata_20261202 TO service_role;
ALTER TABLE public.backup_juntei_procuracao_renata_20261202 ENABLE ROW LEVEL SECURITY;
SET LOCAL session_replication_role = replica;
UPDATE public.tarefas SET status='cancelado', updated_at=now()
WHERE id IN (SELECT id FROM public.backup_juntei_procuracao_renata_20261202);