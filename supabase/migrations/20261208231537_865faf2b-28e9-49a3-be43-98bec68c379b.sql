CREATE OR REPLACE FUNCTION public.vincular_tarefa_processo_por_texto()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE d text; v_id uuid; n int;
BEGIN
  IF NEW.processo_id IS NOT NULL THEN RETURN NEW; END IF;
  d := (regexp_match(regexp_replace(coalesce(NEW.observacoes,'')||' '||coalesce(NEW.descricao,''),'[.\-]','','g'),'(\d{20})'))[1];
  IF d IS NULL THEN RETURN NEW; END IF;
  SELECT count(*), min(id::text)::uuid INTO n, v_id FROM processos WHERE regexp_replace(coalesce(numero,''),'\D','','g') = d;
  IF n = 1 THEN NEW.processo_id := v_id; END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_vincular_tarefa_processo_texto ON public.tarefas;
CREATE TRIGGER trg_vincular_tarefa_processo_texto BEFORE INSERT OR UPDATE OF observacoes, descricao, processo_id ON public.tarefas
FOR EACH ROW EXECUTE FUNCTION public.vincular_tarefa_processo_por_texto();

CREATE TABLE public.backup_vinculo_tarefas_obs_20261208 AS
WITH c AS (SELECT t.id, (regexp_match(regexp_replace(coalesce(t.observacoes,'')||' '||coalesce(t.descricao,''),'[.\-]','','g'),'(\d{20})'))[1] d
  FROM tarefas t WHERE t.processo_id IS NULL AND (t.observacoes ~ '\d{7}' OR t.descricao ~ '\d{7}')),
m AS (SELECT c.id, min(p.id::text)::uuid pid, count(*) n FROM c JOIN processos p ON regexp_replace(coalesce(p.numero,''),'\D','','g')=c.d WHERE c.d IS NOT NULL GROUP BY c.id)
SELECT id AS tarefa_id, pid AS processo_id_novo, now() AS feito_em FROM m WHERE n = 1;
GRANT ALL ON public.backup_vinculo_tarefas_obs_20261208 TO service_role;
ALTER TABLE public.backup_vinculo_tarefas_obs_20261208 ENABLE ROW LEVEL SECURITY;

UPDATE public.tarefas t SET processo_id = b.processo_id_novo
FROM public.backup_vinculo_tarefas_obs_20261208 b WHERE b.tarefa_id = t.id AND t.processo_id IS NULL;