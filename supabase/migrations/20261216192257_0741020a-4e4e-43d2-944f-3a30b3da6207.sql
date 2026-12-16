CREATE TABLE public.ia_pessoal_usuario (
  user_id uuid PRIMARY KEY,
  fornecedor text NOT NULL CHECK (fornecedor IN ('gemini','openai','anthropic')),
  modelo text NOT NULL,
  modelo_avancado text,
  chave_cifrada text NOT NULL,
  chave_final text NOT NULL,
  ativo boolean NOT NULL DEFAULT true,
  aceite_sigilo_em timestamptz NOT NULL DEFAULT now(),
  testado_em timestamptz,
  ultimo_erro text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

REVOKE ALL ON public.ia_pessoal_usuario FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.ia_pessoal_usuario TO service_role;

ALTER TABLE public.ia_pessoal_usuario ENABLE ROW LEVEL SECURITY;

COMMENT ON TABLE public.ia_pessoal_usuario IS 'Chave de API pessoal de IA por usuario, cifrada (AES-GCM). Sem politica de proposito: so o service_role acessa, pelas funcoes ia-pessoal e _shared/ia-pessoal.ts.';

CREATE OR REPLACE FUNCTION public.ia_pessoal_usuario_touch()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_ia_pessoal_usuario_touch
BEFORE UPDATE ON public.ia_pessoal_usuario
FOR EACH ROW EXECUTE FUNCTION public.ia_pessoal_usuario_touch();

ALTER TABLE public.ai_usage_logs
  ADD COLUMN IF NOT EXISTS origem_credencial text NOT NULL DEFAULT 'escritorio',
  ADD COLUMN IF NOT EXISTS fornecedor text;