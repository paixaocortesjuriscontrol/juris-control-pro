ALTER TABLE public.coordenacoes
  ADD COLUMN IF NOT EXISTS acompanhamento_ia_modo text NOT NULL DEFAULT 'por_processo',
  ADD COLUMN IF NOT EXISTS acompanhamento_ia_alterado_por uuid,
  ADD COLUMN IF NOT EXISTS acompanhamento_ia_alterado_em timestamptz;

ALTER TABLE public.coordenacoes
  ADD CONSTRAINT coordenacoes_acompanhamento_ia_modo_chk
  CHECK (acompanhamento_ia_modo IN ('por_processo', 'todos'));

ALTER TABLE public.processos
  ADD COLUMN IF NOT EXISTS acompanhamento_ia boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS acompanhamento_ia_alterado_por uuid,
  ADD COLUMN IF NOT EXISTS acompanhamento_ia_alterado_em timestamptz;

ALTER TABLE public.acompanhamento_especial_eventos
  ADD COLUMN IF NOT EXISTS ia_categoria text,
  ADD COLUMN IF NOT EXISTS ia_resumo text,
  ADD COLUMN IF NOT EXISTS ia_confianca text,
  ADD COLUMN IF NOT EXISTS ia_origem text,
  ADD COLUMN IF NOT EXISTS ia_modelo text,
  ADD COLUMN IF NOT EXISTS ia_processado_em timestamptz,
  ADD COLUMN IF NOT EXISTS ia_erro text,
  ADD COLUMN IF NOT EXISTS ia_pendente boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS acomp_eventos_ia_pendente_idx
  ON public.acompanhamento_especial_eventos (processo_id) WHERE ia_pendente;

-- Só quem gere a coordenação (ou administrador) muda a forma de uso da IA.
-- Sem usuário (rotina do servidor) a alteração segue livre.
CREATE OR REPLACE FUNCTION public.proteger_modo_ia_acompanhamento()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
begin
  if auth.uid() is not null and not public._pode_gerir_coordenacao(new.id) then
    raise exception 'Somente coordenadores desta coordenação e administradores alteram o resumo com IA';
  end if;
  new.acompanhamento_ia_alterado_por := auth.uid();
  new.acompanhamento_ia_alterado_em := now();
  return new;
end $$;

DROP TRIGGER IF EXISTS trg_proteger_modo_ia_acompanhamento ON public.coordenacoes;
CREATE TRIGGER trg_proteger_modo_ia_acompanhamento
  BEFORE UPDATE OF acompanhamento_ia_modo ON public.coordenacoes
  FOR EACH ROW
  WHEN (OLD.acompanhamento_ia_modo IS DISTINCT FROM NEW.acompanhamento_ia_modo)
  EXECUTE FUNCTION public.proteger_modo_ia_acompanhamento();

CREATE OR REPLACE FUNCTION public.salvar_modo_ia_acompanhamento(_coord uuid, _modo text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
declare v text;
begin
  if not public._pode_gerir_coordenacao(_coord) then
    raise exception 'Somente coordenadores desta coordenação e administradores alteram o resumo com IA';
  end if;
  if _modo not in ('por_processo', 'todos') then raise exception 'Opção inválida'; end if;
  update coordenacoes set acompanhamento_ia_modo = _modo where id = _coord returning acompanhamento_ia_modo into v;
  if v is null then raise exception 'Coordenação não encontrada'; end if;
  return v;
end $$;

REVOKE ALL ON FUNCTION public.salvar_modo_ia_acompanhamento(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.salvar_modo_ia_acompanhamento(uuid, text) TO authenticated, service_role;

-- Registra quem ligou ou desligou a opção no processo.
CREATE OR REPLACE FUNCTION public.registrar_alteracao_ia_acompanhamento()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
begin
  new.acompanhamento_ia_alterado_por := auth.uid();
  new.acompanhamento_ia_alterado_em := now();
  return new;
end $$;

DROP TRIGGER IF EXISTS trg_registrar_alteracao_ia_acompanhamento ON public.processos;
CREATE TRIGGER trg_registrar_alteracao_ia_acompanhamento
  BEFORE UPDATE OF acompanhamento_ia ON public.processos
  FOR EACH ROW
  WHEN (OLD.acompanhamento_ia IS DISTINCT FROM NEW.acompanhamento_ia)
  EXECUTE FUNCTION public.registrar_alteracao_ia_acompanhamento();