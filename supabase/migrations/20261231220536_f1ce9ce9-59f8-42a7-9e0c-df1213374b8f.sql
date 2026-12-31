GRANT SELECT ON public.backup_audiencia_ano_22027_20261203, public.backup_djen_leituras_isabela_20261202_disp26 TO authenticated;
GRANT ALL ON public.backup_audiencia_ano_22027_20261203, public.backup_djen_leituras_isabela_20261202_disp26 TO service_role;
CREATE POLICY "Somente admin" ON public.backup_audiencia_ano_22027_20261203 FOR SELECT TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Somente admin" ON public.backup_djen_leituras_isabela_20261202_disp26 FOR SELECT TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));