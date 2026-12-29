DROP POLICY "Admins leem comparacoes kurier teste" ON public.comparacoes_kurier_teste;
CREATE POLICY "Admins leem comparacoes kurier teste" ON public.comparacoes_kurier_teste
  FOR SELECT TO authenticated USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::app_role)));

DROP POLICY "Admins leem itens da comparacao kurier teste" ON public.comparacoes_kurier_teste_itens;
CREATE POLICY "Admins leem itens da comparacao kurier teste" ON public.comparacoes_kurier_teste_itens
  FOR SELECT TO authenticated USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::app_role)));

DROP POLICY "Admins registram conferencia manual" ON public.comparacoes_kurier_teste_itens;
CREATE POLICY "Admins registram conferencia manual" ON public.comparacoes_kurier_teste_itens
  FOR UPDATE TO authenticated USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::app_role)))
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin'::app_role)));

DROP POLICY "Admins leem config da comparacao kurier teste" ON public.comparacao_kurier_teste_config;
CREATE POLICY "Admins leem config da comparacao kurier teste" ON public.comparacao_kurier_teste_config
  FOR SELECT TO authenticated USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::app_role)));

DROP POLICY "Admins ajustam config da comparacao kurier teste" ON public.comparacao_kurier_teste_config;
CREATE POLICY "Admins ajustam config da comparacao kurier teste" ON public.comparacao_kurier_teste_config
  FOR UPDATE TO authenticated USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::app_role)))
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin'::app_role)) AND dias_para_liberar BETWEEN 1 AND 60);