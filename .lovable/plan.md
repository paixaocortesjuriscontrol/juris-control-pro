# Corrigir a classificação dos 139 compromissos Projuris (Santander Cível, 01/11 a 13/11)

## O que foi confirmado
O Dr. Jhonatan tem razão. Os 139 compromissos foram gravados todos como atividades do tipo tarefa, ignorando a coluna CLASSIFICAÇÃO da planilha:
- 41 aparecem como **PRAZO** (os 76 que já existiam mantiveram o tipo antigo).
- Os outros estão como Análise, Defesa, Intimação, Audiência ou Tarefa, mas **todos ficaram na lista de tarefas**: nenhum foi gravado como Evento ou como Audiência de verdade.

Na planilha: 96 eventos, 32 audiências e 11 tarefas.

## O que será feito
1. Guardar uma cópia dos 139 registros atuais e de seus responsáveis e comentários.
2. **96 eventos** → criar como Evento na agenda (data e horário de início/término do compromisso, título, observações, processo quando houver, responsáveis e situação "Concluído").
3. **32 audiências** → criar como Audiência (data e hora do compromisso, título, observações, processo quando houver, envolvidos e situação concluída).
4. **11 tarefas** → continuam como tarefa, com o tipo corrigido para TAREFA (nenhuma fica como PRAZO).
5. As 128 cópias erradas (eventos e audiências) saem da lista de tarefas como "Cancelado (oculto)", para não aparecer em duplicidade e podendo ser revertidas.
6. Nada dispara avisos ou e-mails; nenhuma outra coordenação é tocada.
7. Planilha de conferência com a classificação final de cada TAR.

## Detalhes técnicos
- Fonte: coluna CLASSIFICAÇÃO do arquivo enviado (139 linhas, chave `Identificador` = `tarefas.identificador_projuris`, coordenação 968631d0-…).
- Backup em tabelas `backup_reclass_compromissos_civel_20261202_*`.
- Eventos em `eventos_agenda` (+ `evento_responsaveis`); audiências na tabela de audiências (+ `audiencia_envolvidos`); conferir colunas obrigatórias antes do INSERT.
- Tarefas: `tipo_tarefa='TAREFA'`, `tipo_registro='tarefa'`.
- Copias em `tarefas`: `status='cancelado_oculto'`; comentários copiados para o novo item.
- Executar com `session_replication_role = replica` e `app.sem_notificacao`.
