DROP POLICY "Carga temporaria backup buscas planilha 20261215" ON public.backup_buscas_djen_planilha_20261215;
REVOKE ALL ON public.backup_buscas_djen_planilha_20261215 FROM anon;
DROP POLICY "Admins leem backup buscas planilha 20261215" ON public.backup_buscas_djen_planilha_20261215;
CREATE POLICY "Admins leem backup buscas planilha 20261215"
  ON public.backup_buscas_djen_planilha_20261215 FOR SELECT TO authenticated
  USING (public.has_role((select auth.uid()), 'admin'::public.app_role));