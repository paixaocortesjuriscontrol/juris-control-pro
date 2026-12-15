CREATE OR REPLACE FUNCTION public.sou_participante_audiencia(_audiencia uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (SELECT 1 FROM public.audiencias_advogados WHERE audiencia_id = _audiencia AND advogado_id = auth.uid())
      OR EXISTS (SELECT 1 FROM public.audiencia_envolvidos WHERE audiencia_id = _audiencia AND usuario_id = auth.uid())
$$;

REVOKE ALL ON FUNCTION public.sou_participante_audiencia(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.sou_participante_audiencia(uuid) TO authenticated, service_role;

CREATE INDEX IF NOT EXISTS idx_audiencias_advogados_adv_aud ON public.audiencias_advogados (advogado_id, audiencia_id);
CREATE INDEX IF NOT EXISTS idx_audiencia_envolvidos_usu_aud ON public.audiencia_envolvidos (usuario_id, audiencia_id);

CREATE POLICY "Participantes veem a audiencia"
ON public.audiencias_detectadas
FOR SELECT
TO authenticated
USING (public.sou_participante_audiencia(id));