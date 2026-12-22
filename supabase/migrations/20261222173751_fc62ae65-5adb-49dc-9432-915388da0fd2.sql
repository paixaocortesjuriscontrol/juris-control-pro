ALTER TABLE public.tarefas ADD COLUMN eh_defesa boolean NOT NULL DEFAULT false;
COMMENT ON COLUMN public.tarefas.eh_defesa IS 'Marcação explícita de prazo de defesa; não altera o tipo base nem seus vínculos.';
CREATE OR REPLACE FUNCTION public.validar_marcacao_defesa() RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
BEGIN
 IF NEW.eh_defesa AND lower(coalesce(NEW.tipo_registro,'')) <> 'prazo' AND upper(coalesce(NEW.tipo_tarefa,'')) NOT LIKE 'PRAZO%' THEN
  RAISE EXCEPTION 'Somente prazos podem ser marcados como defesa. Desmarque É uma defesa antes de mudar o tipo.';
 END IF;
 RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.validar_marcacao_defesa() FROM PUBLIC, anon;
CREATE TRIGGER validar_marcacao_defesa BEFORE INSERT OR UPDATE OF eh_defesa,tipo_registro,tipo_tarefa ON public.tarefas FOR EACH ROW EXECUTE FUNCTION public.validar_marcacao_defesa();
CREATE INDEX tarefas_defesas_periodo_idx ON public.tarefas(coordenacao_id,data_vencimento,id) WHERE eh_defesa;
