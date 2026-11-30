CREATE TABLE public.processos_vinculos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  processo_origem_id uuid NOT NULL REFERENCES public.processos(id) ON DELETE CASCADE,
  processo_vinculado_id uuid NOT NULL REFERENCES public.processos(id) ON DELETE CASCADE,
  tipo_vinculo text NOT NULL,
  descricao text,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT processos_vinculos_distintos CHECK (processo_origem_id <> processo_vinculado_id),
  CONSTRAINT processos_vinculos_par_unico UNIQUE (processo_origem_id, processo_vinculado_id)
);
CREATE INDEX idx_processos_vinculos_origem ON public.processos_vinculos(processo_origem_id);
CREATE INDEX idx_processos_vinculos_vinculado ON public.processos_vinculos(processo_vinculado_id);
GRANT SELECT, INSERT, DELETE ON public.processos_vinculos TO authenticated;
GRANT ALL ON public.processos_vinculos TO service_role;
ALTER TABLE public.processos_vinculos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Ver vínculos de processos acessíveis" ON public.processos_vinculos FOR SELECT TO authenticated
USING (public.can_access_processo((select auth.uid()), processo_origem_id) OR public.can_access_processo((select auth.uid()), processo_vinculado_id));
CREATE POLICY "Criar vínculos em processos acessíveis" ON public.processos_vinculos FOR INSERT TO authenticated
WITH CHECK (created_by = (select auth.uid()) AND (public.can_access_processo((select auth.uid()), processo_origem_id) OR public.can_access_processo((select auth.uid()), processo_vinculado_id)));
CREATE POLICY "Remover vínculos: criador, coordenador ou admin" ON public.processos_vinculos FOR DELETE TO authenticated
USING (created_by = (select auth.uid()) OR public.is_admin_or_coordenador((select auth.uid())));

CREATE TABLE public.processos_vinculos_auditoria (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  acao text NOT NULL,
  vinculo_id uuid,
  processo_origem_id uuid,
  processo_vinculado_id uuid,
  tipo_vinculo text,
  usuario_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_pva_origem ON public.processos_vinculos_auditoria(processo_origem_id);
CREATE INDEX idx_pva_vinculado ON public.processos_vinculos_auditoria(processo_vinculado_id);
GRANT SELECT ON public.processos_vinculos_auditoria TO authenticated;
GRANT ALL ON public.processos_vinculos_auditoria TO service_role;
ALTER TABLE public.processos_vinculos_auditoria ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Ver auditoria de vínculos acessíveis" ON public.processos_vinculos_auditoria FOR SELECT TO authenticated
USING (public.can_access_processo((select auth.uid()), processo_origem_id) OR public.can_access_processo((select auth.uid()), processo_vinculado_id));

CREATE OR REPLACE FUNCTION public.auditar_processos_vinculos()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r record;
BEGIN
  IF TG_OP = 'DELETE' THEN r := OLD; ELSE r := NEW; END IF;
  INSERT INTO public.processos_vinculos_auditoria(acao, vinculo_id, processo_origem_id, processo_vinculado_id, tipo_vinculo, usuario_id)
  VALUES (CASE WHEN TG_OP = 'DELETE' THEN 'removido' ELSE 'criado' END, r.id, r.processo_origem_id, r.processo_vinculado_id, r.tipo_vinculo, auth.uid());
  RETURN NULL;
END $$;
REVOKE EXECUTE ON FUNCTION public.auditar_processos_vinculos() FROM public, anon, authenticated;
CREATE TRIGGER trg_auditar_processos_vinculos AFTER INSERT OR DELETE ON public.processos_vinculos
FOR EACH ROW EXECUTE FUNCTION public.auditar_processos_vinculos();