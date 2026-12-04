ALTER TABLE public.dados_benner ADD COLUMN IF NOT EXISTS processo_id uuid REFERENCES public.processos(id) ON DELETE SET NULL;
ALTER TABLE public.dados_benner ADD COLUMN IF NOT EXISTS processo_criado_pela_tst boolean NOT NULL DEFAULT false;
CREATE INDEX IF NOT EXISTS idx_dados_benner_processo_id ON public.dados_benner(processo_id);

CREATE OR REPLACE FUNCTION public.vincular_dados_benner_processo()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_dig text; v_pid uuid; v_criado boolean := false;
BEGIN
  IF lower(trim(coalesce(NEW.situacao_processo,''))) <> 'ativo' THEN RETURN NEW; END IF;
  v_dig := regexp_replace(coalesce(NEW.processo,''), '\D', '', 'g');
  IF length(v_dig) <> 20 THEN RETURN NEW; END IF;

  SELECT id INTO v_pid FROM processos
   WHERE regexp_replace(coalesce(numero,''), '\D', '', 'g') = v_dig AND numero IS NOT NULL AND numero <> '' LIMIT 1;

  IF v_pid IS NULL THEN
    INSERT INTO processos (numero, area, status, coordenacao_id, tribunal, polo_ativo, polo_passivo, dossie_tst, relator, orgao_julgador, data_distribuicao)
    VALUES (substr(v_dig,1,7)||'-'||substr(v_dig,8,2)||'.'||substr(v_dig,10,4)||'.'||substr(v_dig,14,1)||'.'||substr(v_dig,15,2)||'.'||substr(v_dig,17,4),
            'trabalhista', 'ativo', 'b0f690ad-68da-43d7-af5f-9adafeab3fd5', 'TST',
            nullif(trim(NEW.reclamante),''), nullif(trim(NEW.reclamada),''), nullif(trim(NEW.dossie),''),
            nullif(trim(NEW.relator),''), nullif(trim(NEW.turma),''), coalesce(NEW.data_distribuicao_real, NEW.data_distribuicao))
    ON CONFLICT DO NOTHING
    RETURNING id INTO v_pid;
    IF v_pid IS NULL THEN
      SELECT id INTO v_pid FROM processos WHERE regexp_replace(coalesce(numero,''), '\D', '', 'g') = v_dig LIMIT 1;
    ELSE
      v_criado := true;
    END IF;
  ELSE
    UPDATE processos SET
      polo_ativo = coalesce(nullif(polo_ativo,''), nullif(trim(NEW.reclamante),'')),
      polo_passivo = coalesce(nullif(polo_passivo,''), nullif(trim(NEW.reclamada),'')),
      dossie_tst = coalesce(nullif(dossie_tst,''), nullif(trim(NEW.dossie),'')),
      relator = coalesce(nullif(relator,''), nullif(trim(NEW.relator),'')),
      orgao_julgador = coalesce(nullif(orgao_julgador,''), nullif(trim(NEW.turma),'')),
      data_distribuicao = coalesce(data_distribuicao, NEW.data_distribuicao_real, NEW.data_distribuicao)
    WHERE id = v_pid AND (NEW.processo_id IS DISTINCT FROM v_pid OR TG_OP = 'INSERT'
       OR NEW.dossie IS DISTINCT FROM OLD.dossie OR NEW.relator IS DISTINCT FROM OLD.relator OR NEW.turma IS DISTINCT FROM OLD.turma);
  END IF;

  NEW.processo_id := v_pid;
  IF v_criado THEN NEW.processo_criado_pela_tst := true; END IF;
  RETURN NEW;
END $$;

REVOKE EXECUTE ON FUNCTION public.vincular_dados_benner_processo() FROM public, anon;

DROP TRIGGER IF EXISTS trg_vincular_dados_benner_processo ON public.dados_benner;
CREATE TRIGGER trg_vincular_dados_benner_processo
BEFORE INSERT OR UPDATE OF situacao_processo, processo, dossie, relator, turma, processo_id ON public.dados_benner
FOR EACH ROW EXECUTE FUNCTION public.vincular_dados_benner_processo();