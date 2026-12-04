CREATE OR REPLACE FUNCTION public.etiquetar_processo_distribuicao_tst(_processo_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_coord uuid; v_etq uuid;
BEGIN
  SELECT coordenacao_id INTO v_coord FROM processos WHERE id = _processo_id;
  IF v_coord IS NULL THEN RETURN; END IF;
  SELECT id INTO v_etq FROM etiquetas WHERE coordenacao_id = v_coord AND lower(nome) = 'distribuicao_tst';
  IF v_etq IS NULL THEN
    INSERT INTO etiquetas (coordenacao_id, nome, cor) VALUES (v_coord, 'DISTRIBUICAO_TST', '#7c3aed')
    ON CONFLICT (coordenacao_id, lower(nome)) DO NOTHING RETURNING id INTO v_etq;
    IF v_etq IS NULL THEN
      SELECT id INTO v_etq FROM etiquetas WHERE coordenacao_id = v_coord AND lower(nome) = 'distribuicao_tst';
    END IF;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM etiquetas_itens WHERE etiqueta_id = v_etq AND entidade = 'processo' AND entidade_id = _processo_id) THEN
    INSERT INTO etiquetas_itens (etiqueta_id, entidade, entidade_id) VALUES (v_etq, 'processo', _processo_id) ON CONFLICT DO NOTHING;
  END IF;
END $$;
REVOKE EXECUTE ON FUNCTION public.etiquetar_processo_distribuicao_tst(uuid) FROM public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.trg_etiqueta_distribuicao_tst()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.processo_id IS NOT NULL AND (TG_OP = 'INSERT' OR NEW.processo_id IS DISTINCT FROM OLD.processo_id) THEN
    PERFORM etiquetar_processo_distribuicao_tst(NEW.processo_id);
  END IF;
  RETURN NULL;
END $$;
REVOKE EXECUTE ON FUNCTION public.trg_etiqueta_distribuicao_tst() FROM public, anon, authenticated;

DROP TRIGGER IF EXISTS trg_etiqueta_distribuicao_tst ON public.dados_benner;
CREATE TRIGGER trg_etiqueta_distribuicao_tst AFTER INSERT OR UPDATE OF processo_id ON public.dados_benner
FOR EACH ROW EXECUTE FUNCTION public.trg_etiqueta_distribuicao_tst();

-- Se o processo mudar de coordenação, a etiqueta acompanha
CREATE OR REPLACE FUNCTION public.trg_etiqueta_distribuicao_tst_coord()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.coordenacao_id IS DISTINCT FROM OLD.coordenacao_id
     AND EXISTS (SELECT 1 FROM dados_benner WHERE processo_id = NEW.id) THEN
    DELETE FROM etiquetas_itens ei USING etiquetas e
     WHERE ei.etiqueta_id = e.id AND lower(e.nome) = 'distribuicao_tst'
       AND ei.entidade = 'processo' AND ei.entidade_id = NEW.id;
    PERFORM etiquetar_processo_distribuicao_tst(NEW.id);
  END IF;
  RETURN NULL;
END $$;
REVOKE EXECUTE ON FUNCTION public.trg_etiqueta_distribuicao_tst_coord() FROM public, anon, authenticated;
DROP TRIGGER IF EXISTS trg_etiqueta_distribuicao_tst_coord ON public.processos;
CREATE TRIGGER trg_etiqueta_distribuicao_tst_coord AFTER UPDATE OF coordenacao_id ON public.processos
FOR EACH ROW EXECUTE FUNCTION public.trg_etiqueta_distribuicao_tst_coord();