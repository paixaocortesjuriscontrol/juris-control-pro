# Retirar os 256 processos da coordenação da Dra. Janaina

## O que será feito
1. Reconferir os números da planilha (256 processos) e contar o que ainda está na coordenação da Dra. Janaina: processos com ela como principal, ligações dela como coordenação responsável e atividades (tarefas/prazos/atas, audiências e eventos). O levantamento anterior indicava 132 processos, 130 ligações, 2.241 tarefas/prazos, 140 audiências e 3 eventos.
2. Guardar cópia de tudo que vai mudar (backup em tabela própria, com o valor anterior), para poder desfazer.
3. Passar a coordenação principal desses processos para a Coordenação GOL.
4. Retirar a coordenação da Dra. Janaina das coordenações responsáveis desses 256 processos.
5. Passar para a Coordenação GOL todas as atividades desses processos que hoje estão na coordenação dela.
6. Conferência final: contagem antes/depois e confirmação de que nada desses 256 ficou na coordenação dela.

## Sem alertas nem e-mails
- A troca é feita sem disparar avisos: as mudanças não entram na fila de notificações e nenhum e-mail, alerta no sistema ou WhatsApp é enviado.
- Depois da troca, conferir que a fila de notificações não recebeu nenhum item desta operação; se algum entrar, ele é removido antes de ser enviado.

## O que não muda
- Nada é apagado.
- Responsáveis, envolvidos, comentários, datas e situações das atividades ficam iguais.
- Outros processos e atividades da Dra. Janaina, fora da planilha, não são tocados.
- O histórico de auditoria registra a troca normalmente.

## Detalhes técnicos
- Filtro: `processos.numero` exatamente igual aos 256 números da planilha; origem `9d4e11e2-e81f-45ef-a8d4-977ddf371e18`, destino GOL `f5a0ac48-7461-49c1-9151-219e570831bd`.
- Backup `backup_migracao_janaina_gol_20261209` (RLS ligada, sem política) com tabela, id, coluna e valor antigo.
- Tabelas: `processos.coordenacao_id`, `processos_coordenacoes_responsaveis` (remover só a linha da coordenação dela), `tarefas`, `audiencias_detectadas`, `eventos_agenda` (só `coordenacao_id` = origem e processo na lista).
- Notificações: executar numa transação com `SET LOCAL session_replication_role = replica` apenas se permitido; caso contrário, registrar o horário de início e apagar de `notificacoes_fila` as linhas criadas pela operação antes do envio. Triggers de vínculo e auditoria são preservados.
