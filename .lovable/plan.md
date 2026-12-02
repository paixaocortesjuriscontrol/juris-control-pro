# Conferência das atividades Projuris de 01/11 a 13/11 (Santander Cível)

## O que foi confirmado agora
- No sistema, a Santander Cível tem 2.619 atividades migradas do Projuris com data entre 01/11 e 13/11/2026; 1.192 estão abertas (1.148 pendentes, 26 em execução, 11 a confirmar, 7 em revisão).
- Das 1.192 abertas, 725 têm algum registro de alteração depois da importação de 25/11 — precisam de conferência antes de mexer.
- Os arquivos enviados (tarefa e vínculos, gerados até 13/11/2026 às 19:08) não trazem a situação das atividades; a situação fica nas tabelas de evento/situação do Projuris.

## Passos
1. Pedir os arquivos de 13/11 que trazem a situação: `tarefaevento` e `tarefaeventosituacao` (mesma exportação dos enviados).
2. Cruzar cada atividade aberta de 01/11 a 13/11 com o código Projuris e a situação final do Projuris em 13/11.
3. Gerar um Excel de conferência, sem alterar nada: atividade, processo, data, situação no JC, situação no Projuris, se alguém da equipe mexeu (quem e quando) e a ação proposta.
4. Após aprovação do Excel: fazer backup e atualizar para a situação do Projuris somente as atividades que ninguém da equipe alterou, sem enviar notificações; as alteradas pela equipe ficam como estão e são listadas.
5. Conferir os totais por tipo e situação após a correção e comparar com o Projuris.

## Técnico
- Mapeamento de situação reutiliza a regra existente (tarefaeventosituacao → status), nunca inferida pela data.
- Correção registrada em auditoria_tarefas; backup em tabela `backup_status_pj_0111_1311_20261202`.
- Se o usuário preferir, o passo 1 pode ser substituído pela regra informada pelo Dr. Jhonatan (tudo até 13/11 concluído no Projuris), mas isso é menos seguro.
