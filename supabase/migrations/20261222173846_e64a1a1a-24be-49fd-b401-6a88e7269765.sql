DO $$
DECLARE r record; definicao text; nova text;
BEGIN
 FOR r IN SELECT p.oid,p.proname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.proname IN ('get_agenda_pessoal','get_agenda_escritorio') LOOP
  definicao := pg_get_functiondef(r.oid);
  nova := replace(definicao,'t.data_cumprimento, t.tipo_tarefa, t.status','t.data_cumprimento, t.tipo_tarefa, t.eh_defesa, t.status');
  IF nova=definicao THEN RAISE EXCEPTION 'Não foi possível localizar o retorno de tarefas em %',r.proname; END IF;
  EXECUTE nova;
 END LOOP;
END;
$$;