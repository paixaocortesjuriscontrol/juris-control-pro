-- Teste somente de leitura: confere os tipos emitidos e a validação real do sininho.
WITH definicoes AS (
  SELECT
    pg_get_functiondef('public.reaper_execucoes_servidor_travadas()'::regprocedure) AS reaper,
    pg_get_functiondef('public.notificar_conclusao_retomada_servidor()'::regprocedure) AS retomada,
    (SELECT pg_get_constraintdef(oid) FROM pg_constraint
     WHERE conrelid = 'public.notificacoes'::regclass
       AND conname = 'notificacoes_tipo_check') AS validacao
), casos AS (
  SELECT 'Finalização travada' AS regra, 'warning' AS esperado,
    substring(reaper FROM '''([^'']+)'', ''/djen-servidor'', jsonb_build_object\(''execucao_id'', r.id\)') AS atual,
    validacao FROM definicoes
  UNION ALL
  SELECT 'Busca interrompida', 'warning',
    substring(reaper FROM 'v_msg, ''([^'']+)'', ''/djen-servidor'''), validacao FROM definicoes
  UNION ALL
  SELECT 'Nova tentativa concluída', 'success',
    substring(retomada FROM 'CASE WHEN NEW.status=''concluido'' THEN ''([^'']+)'' ELSE ''[^'']+'' END,\s*''/djen-servidor'''), validacao FROM definicoes
  UNION ALL
  SELECT 'Nova tentativa falhou', 'warning',
    substring(retomada FROM 'CASE WHEN NEW.status=''concluido'' THEN ''[^'']+'' ELSE ''([^'']+)'' END,\s*''/djen-servidor'''), validacao FROM definicoes
)
SELECT regra, esperado, atual,
  COALESCE(atual = esperado AND position(quote_literal(atual) || '::text' IN validacao) > 0, false) AS passou
FROM casos;