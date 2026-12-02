SET LOCAL session_replication_role = replica;
SELECT set_config('app.sem_notificacao','1',true);
CREATE TEMP TABLE _m ON COMMIT DROP AS
 SELECT t.id, substring(t.observacoes from 'Identificador Projuris: (TAR\.[0-9]+)') tar
 FROM public.tarefas t WHERE t.id IN (SELECT id FROM public.backup_projuris_civel_compromissos_20261202)
 AND t.coordenacao_id='968631d0-6659-46f1-b45d-899892cb0121';
INSERT INTO public.backup_tipo_compromissos_civel_20261202
 SELECT t.id, _m.tar, t.tipo_tarefa, t.tipo_registro, now() FROM public.tarefas t JOIN _m ON _m.id=t.id;
UPDATE public.tarefas t SET tipo_registro='tarefa', tipo_tarefa = CASE
  WHEN _m.tar IN ('TAR.0102555','TAR.0103140','TAR.0102453','TAR.0102891','TAR.0102454','TAR.0102455','TAR.0102456','TAR.0102611','TAR.0102457','TAR.0102458','TAR.0103656','TAR.0103661','TAR.0103662','TAR.0103659','TAR.0103663','TAR.0103664','TAR.0103657','TAR.0103665','TAR.0103666','TAR.0103668','TAR.0103669','TAR.0103670','TAR.0103671','TAR.0103786','TAR.0103672','TAR.0103673','TAR.0103788','TAR.0103674','TAR.0103675','TAR.0103677','TAR.0103658','TAR.0103050') THEN 'AUDIÊNCIA'
  WHEN _m.tar IN ('TAR.0090415','TAR.0099058','TAR.0099059','TAR.0101573','TAR.0096853','TAR.0102414','TAR.0102536','TAR.0102537','TAR.0099699','TAR.0100788','TAR.0101597') THEN 'TAREFA'
  ELSE 'EVENTO' END
 FROM _m WHERE _m.id=t.id AND _m.tar IS NOT NULL;