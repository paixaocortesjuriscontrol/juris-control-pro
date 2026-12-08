CREATE POLICY "Controladoria ve auditoria da coordenacao" ON public.auditoria_tarefas
FOR SELECT TO authenticated
USING (coordenacao_id IS NOT NULL AND EXISTS (
  SELECT 1 FROM public.membros_coordenacao m
  WHERE m.coordenacao_id = auditoria_tarefas.coordenacao_id
    AND m.usuario_id = auth.uid()
    AND lower(m.cargo) LIKE 'controlad%'));