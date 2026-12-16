ALTER TABLE public.processos
  ADD COLUMN IF NOT EXISTS acompanhamento_tribunais_superiores boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS numeros_tribunais_superiores jsonb NOT NULL DEFAULT '[]'::jsonb;

COMMENT ON COLUMN public.processos.acompanhamento_tribunais_superiores IS 'Acompanhamento Especial também verifica STJ/STF/TST na Judit (30% a mais por verificação). Desligado por padrão.';
COMMENT ON COLUMN public.processos.numeros_tribunais_superiores IS 'Números do processo em tribunais superiores já descobertos pela Judit: [{numero, tribunal, instancia, descoberto_em}].';