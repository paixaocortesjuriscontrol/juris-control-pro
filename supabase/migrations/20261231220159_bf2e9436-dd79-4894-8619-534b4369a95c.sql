CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  -- Conta nova nasce desativada e sem perfil; a liberação é feita somente pelas
  -- rotinas do servidor que conferem quem está criando a conta.
  INSERT INTO public.profiles (id, nome, email, ativo)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data ->> 'nome', NEW.email), NEW.email, false)
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$function$;