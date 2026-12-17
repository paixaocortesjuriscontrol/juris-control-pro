ALTER TABLE public.processos
  ADD COLUMN IF NOT EXISTS acompanhamento_ultima_tentativa_em timestamptz,
  ADD COLUMN IF NOT EXISTS acompanhamento_tentativas_dia smallint NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS acompanhamento_ultima_falha text;

CREATE INDEX IF NOT EXISTS processos_acomp_fila_idx
  ON public.processos (acompanhamento_ultima_tentativa_em NULLS FIRST)
  WHERE acompanhamento_especial = true;