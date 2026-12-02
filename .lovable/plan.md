# Corrigir o tipo dos 139 compromissos Projuris (Santander Cível, 01/11 a 13/11)

## O que foi confirmado
O Dr. Jhonatan tem razão. Os 139 compromissos foram cadastrados sem seguir a coluna CLASSIFICAÇÃO da planilha: 41 aparecem como PRAZO e os demais como Análise, Defesa, Intimação, Audiência ou Tarefa.

Na planilha: 96 eventos, 32 audiências e 11 tarefas.

## O que será feito
1. Guardar uma cópia do tipo atual dos 139 registros.
2. Alterar só o tipo de cada um, conforme a CLASSIFICAÇÃO da planilha: EVENTO, AUDIÊNCIA ou TAREFA. Nenhum fica como PRAZO.
3. Nada é cancelado, apagado ou duplicado; situação, datas, responsáveis e comentários continuam iguais.
4. Nada dispara avisos ou e-mails; nenhuma outra coordenação é tocada.
5. Planilha de conferência com o tipo anterior e o novo de cada TAR.

## Detalhes técnicos
- Chave: `Identificador` = `tarefas.identificador_projuris`, coordenação 968631d0-6659-46f1-b45d-899892cb0121.
- Backup `backup_tipo_compromissos_civel_20261202` (id, tipo_tarefa, tipo_registro).
- UPDATE `tipo_tarefa` = EVENTO / AUDIÊNCIA / TAREFA e `tipo_registro='tarefa'`.
- Antes de aplicar, conferir como a agenda pinta e filtra `tipo_tarefa` EVENTO/AUDIÊNCIA (cores e filtros por tipo) e, se faltar, ajustar só essa leitura visual.
- Executar com `session_replication_role = replica` e `app.sem_notificacao`.
