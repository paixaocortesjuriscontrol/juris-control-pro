CREATE TABLE public.backup_isabela_santander_civel_20261209 AS
SELECT r.* FROM public.processos_responsaveis r
JOIN public.processos p ON p.id = r.processo_id
WHERE p.coordenacao_id = '968631d0-6659-46f1-b45d-899892cb0121';
GRANT ALL ON public.backup_isabela_santander_civel_20261209 TO service_role;
ALTER TABLE public.backup_isabela_santander_civel_20261209 ENABLE ROW LEVEL SECURITY;

UPDATE public.processos_responsaveis r SET ativo = true, updated_at = now()
FROM public.processos p
WHERE p.id = r.processo_id AND p.coordenacao_id = '968631d0-6659-46f1-b45d-899892cb0121'
  AND r.usuario_id = 'e731382b-ab60-4809-afd2-127446a2ffd8' AND r.ativo IS DISTINCT FROM true;

INSERT INTO public.processos_responsaveis (processo_id, usuario_id, coordenacao_id, papel, ativo)
SELECT p.id, 'e731382b-ab60-4809-afd2-127446a2ffd8', '968631d0-6659-46f1-b45d-899892cb0121', 'responsavel', true
FROM public.processos p
WHERE p.coordenacao_id = '968631d0-6659-46f1-b45d-899892cb0121'
  AND NOT EXISTS (SELECT 1 FROM public.processos_responsaveis r WHERE r.processo_id = p.id AND r.usuario_id = 'e731382b-ab60-4809-afd2-127446a2ffd8');