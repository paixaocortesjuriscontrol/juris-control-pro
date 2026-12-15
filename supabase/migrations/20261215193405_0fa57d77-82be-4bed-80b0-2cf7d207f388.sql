CREATE TABLE public.backup_buscas_djen_planilha_20261215 (
  numero text PRIMARY KEY CHECK (numero ~ '^[0-9]{20}$'),
  busca_id uuid,
  criado_em timestamptz NOT NULL DEFAULT now()
);
GRANT INSERT ON public.backup_buscas_djen_planilha_20261215 TO anon;
GRANT SELECT ON public.backup_buscas_djen_planilha_20261215 TO authenticated;
GRANT ALL ON public.backup_buscas_djen_planilha_20261215 TO service_role;
ALTER TABLE public.backup_buscas_djen_planilha_20261215 ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins leem backup buscas planilha 20261215"
  ON public.backup_buscas_djen_planilha_20261215 FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));
CREATE POLICY "Carga temporaria backup buscas planilha 20261215"
  ON public.backup_buscas_djen_planilha_20261215 FOR INSERT TO anon
  WITH CHECK (busca_id IS NULL);