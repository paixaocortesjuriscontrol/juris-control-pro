-- Etiquetas: verifica as coordenações do usuário uma vez por consulta (mesmo resultado de is_membro_coordenacao).
DROP POLICY IF EXISTS etiquetas_select_membros ON public.etiquetas;
CREATE POLICY etiquetas_select_membros ON public.etiquetas FOR SELECT TO authenticated
USING (
  (SELECT public.has_role(auth.uid(), 'admin'))
  OR coordenacao_id IN (
    SELECT mc.coordenacao_id FROM public.membros_coordenacao mc WHERE mc.usuario_id = (SELECT auth.uid())
    UNION
    SELECT c.id FROM public.coordenacoes c WHERE c.coordenador_id = (SELECT auth.uid())
  )
);

-- Permissões de menu: admin ou membro da coordenação (quem gere já é membro).
DROP POLICY IF EXISTS pmc_select ON public.permissoes_menu_coordenacao;
CREATE POLICY pmc_select ON public.permissoes_menu_coordenacao FOR SELECT TO authenticated
USING (
  (SELECT public.has_role(auth.uid(), 'admin'))
  OR coordenacao_id IN (
    SELECT m.coordenacao_id FROM public.membros_coordenacao m WHERE m.usuario_id = (SELECT auth.uid())
  )
);

-- Herança de etiquetas do processo: aplica só no item novo, em vez de regravar
-- todas as atividades do processo a cada cadastro.
CREATE OR REPLACE FUNCTION public.trg_item_herdar_etiquetas_processo()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  _tipo text;
  _ents text[];
BEGIN
  IF NEW.processo_id IS NULL THEN RETURN NEW; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.etiquetas_itens WHERE entidade='processo' AND entidade_id=NEW.processo_id) THEN
    RETURN NEW;
  END IF;

  IF TG_TABLE_NAME = 'tarefas' THEN
    _tipo := upper(btrim(COALESCE(NEW.tipo_tarefa, '')));
    _ents := ARRAY['tarefa', CASE _tipo
      WHEN 'PRAZO' THEN 'prazo' WHEN 'AUDIÊNCIA' THEN 'audiencia' WHEN 'AUDIENCIA' THEN 'audiencia'
      WHEN 'EVENTO' THEN 'evento' WHEN 'PARCELAMENTO' THEN 'parcelamento'
      WHEN 'PARCELAMENTO_RECORRENTE' THEN 'parcelamento' ELSE 'tarefa' END];
  ELSIF TG_TABLE_NAME = 'eventos_agenda' THEN
    _tipo := upper(btrim(COALESCE(NEW.tipo, '')));
    _ents := ARRAY['evento', CASE _tipo
      WHEN 'PARCELAMENTO' THEN 'parcelamento' WHEN 'PARCELAMENTO_RECORRENTE' THEN 'parcelamento' ELSE 'evento' END];
  ELSE
    _ents := ARRAY['audiencia'];
  END IF;

  UPDATE public.etiquetas e SET modulos = array_append(e.modulos, 'itens')
   WHERE e.id IN (SELECT etiqueta_id FROM public.etiquetas_itens WHERE entidade='processo' AND entidade_id=NEW.processo_id)
     AND NOT ('itens' = ANY (COALESCE(e.modulos, ARRAY[]::text[])));

  INSERT INTO public.etiquetas_itens (etiqueta_id, entidade, entidade_id, created_by)
  SELECT DISTINCT pe.etiqueta_id, x.ent, NEW.id, NULL::uuid
    FROM public.etiquetas_itens pe
    CROSS JOIN unnest(_ents) AS x(ent)
   WHERE pe.entidade='processo' AND pe.entidade_id=NEW.processo_id
  ON CONFLICT (entidade, entidade_id, etiqueta_id) DO NOTHING;

  RETURN NEW;
END;
$$;