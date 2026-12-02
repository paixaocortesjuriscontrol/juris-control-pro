# Conferência das atividades Projuris de 01/11 a 13/11 (Santander Cível)

## O que os arquivos mostram
- O backup enviado (tarefaevento/tarefaeventosituacao) foi atualizado até 15/11/2026 às 18:47 BRT — não é de 30/10.
- As 1.192 atividades abertas no Juris Control com data entre 01/11 e 13/11 estão TODAS abertas também nesse backup: 1.148 Pendente, 26 Em execução, 11 A confirmar, 7 Revisão. A migração copiou exatamente o que o arquivo diz.
- 725 dessas 1.192 já foram alteradas pela equipe no Juris Control depois de 25/11.
- Conclusão: a diferença vem do conteúdo do backup, não de falha na importação. Ou as atividades foram concluídas no Projuris depois de 15/11, ou a tela do Projuris que o Dr. Jhonatan está vendo usa outro filtro (por exemplo, data de conclusão em vez de data do prazo).

## Passos
1. Gerar Excel de conferência (sem alterar nada) com as 1.192: código TAR, processo, título, data, situação no JC, situação no backup, se a equipe alterou (quem/quando).
2. Pedir ao Dr. Jhonatan 2 ou 3 códigos TAR da lista que ele vê como concluídos no Projuris, para confirmar a causa.
3. Se ele confirmar que tudo de 01/11 a 13/11 deve ficar concluído: fazer backup e marcar como "cumprido" só as atividades que a equipe não alterou (467), sem notificar; as 725 alteradas ficam como estão e vão listadas no Excel.
4. Conferir os totais por situação depois da correção.

## Técnico
- Cruzamento por `tarefas.identificador_projuris` = `tarefaevento.cdtarefaevento`; situação via `tarefaeventosituacao.nmsituacao`.
- Backup em `backup_status_pj_0111_1311_20261202`; correção registrada em `auditoria_tarefas`.
