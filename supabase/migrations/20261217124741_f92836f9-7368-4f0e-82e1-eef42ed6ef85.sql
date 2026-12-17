CREATE TABLE public.backup_vinculo_isabela_adm_20261217 (
  tarefa_id uuid PRIMARY KEY,
  processo_id_anterior uuid,
  titulo text,
  data_vencimento date,
  status text,
  copiado_em timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.backup_vinculo_isabela_adm_20261217 TO service_role;
ALTER TABLE public.backup_vinculo_isabela_adm_20261217 ENABLE ROW LEVEL SECURITY;

INSERT INTO public.backup_vinculo_isabela_adm_20261217 (tarefa_id, processo_id_anterior, titulo, data_vencimento, status)
SELECT id, processo_id, titulo, data_vencimento, status::text
FROM public.tarefas
WHERE id IN ('a14ce570-8bcd-421f-9a65-32be31cc36ae','507bdbc6-b4a0-4299-b221-1587111511a2','8cc40f18-5e38-4dd7-a13a-e409a25f9705','06b5ce08-aefe-4051-83ba-482ef61140f8');