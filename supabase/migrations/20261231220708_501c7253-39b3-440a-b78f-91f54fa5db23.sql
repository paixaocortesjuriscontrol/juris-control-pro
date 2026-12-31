CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  -- Conta nova nasce sem perfil (user_roles); só rotinas do servidor que conferem quem
  -- cria a conta definem o perfil. Passa a nascer inativa quando a tela nova de
  -- Administração estiver publicada (a antiga cria a conta pelo navegador).
  INSERT INTO public.profiles (id, nome, email, ativo)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data ->> 'nome', NEW.email), NEW.email, true)
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.proteger_ativo_profile()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  -- Sem usuário na sessão = rotina do servidor ou cadastro; administrador pode alterar.
  IF v_uid IS NULL OR public.has_role(v_uid, 'admin'::app_role) THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'INSERT' THEN
    NEW.ativo := false;
  ELSIF NEW.ativo IS DISTINCT FROM OLD.ativo THEN
    RAISE EXCEPTION 'Somente administradores podem ativar ou desativar contas.' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.proteger_ativo_profile() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_proteger_ativo_profile ON public.profiles;
CREATE TRIGGER trg_proteger_ativo_profile
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.proteger_ativo_profile();