DO $migration$
DECLARE
  original text;
  adjusted text;
BEGIN
  original := pg_get_functiondef('public.reaper_execucoes_servidor_travadas()'::regprocedure);
  IF position('''aviso'', ''/djen-servidor''' IN original) = 0
     OR position('v_msg, ''erro'', ''/djen-servidor''' IN original) = 0 THEN
    RAISE EXCEPTION 'Definição da rotina de avisos diferente da conferida; nenhuma alteração aplicada';
  END IF;
  adjusted := replace(original, '''aviso'', ''/djen-servidor''', '''warning'', ''/djen-servidor''');
  adjusted := replace(adjusted, 'v_msg, ''erro'', ''/djen-servidor''', 'v_msg, ''warning'', ''/djen-servidor''');
  EXECUTE adjusted;

  original := pg_get_functiondef('public.notificar_conclusao_retomada_servidor()'::regprocedure);
  IF position('CASE WHEN NEW.status=''concluido'' THEN ''sucesso'' ELSE ''erro'' END' IN original) = 0 THEN
    RAISE EXCEPTION 'Definição do aviso de retomada diferente da conferida; nenhuma alteração aplicada';
  END IF;
  adjusted := replace(original,
    'CASE WHEN NEW.status=''concluido'' THEN ''sucesso'' ELSE ''erro'' END',
    'CASE WHEN NEW.status=''concluido'' THEN ''success'' ELSE ''warning'' END');
  EXECUTE adjusted;
END;
$migration$;