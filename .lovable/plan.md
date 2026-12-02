# Painel de Controle mais rápido: remover a verificação de workflows item a item

## O que foi encontrado
- A consulta mais repetida do banco é a leitura da situação de uma única tarefa por vez: 83.095 chamadas desde o último reinício das estatísticas.
- A origem é a sincronização de workflows que o Painel roda depois de carregar as atividades (`sincronizarWorkflowsPorItens`): ela busca as 485 etapas de workflow em andamento e, para cada uma, faz uma consulta separada, uma após a outra. Cada abertura do Painel gera cerca de 485 pedidos em fila, por usuário, disputando o banco com as próprias atividades.
- Outras consultas pesadas (gravação de publicações DJEN, ~170 ms cada) vêm do monitoramento e não do Painel; ficam fora deste plano.

## O que muda
1. Trocar as ~485 consultas por no máximo 3 (uma por tipo: tarefas/prazos, audiências, eventos), buscando as situações em lotes de IDs (até 200 por vez, para não estourar o tamanho do endereço).
2. Só avançar as etapas cujo item já está concluído (com ou sem sucesso), exatamente como hoje; nenhuma regra de workflow muda e nada é retomado automaticamente além do que já acontece.
3. Rodar essa sincronização no máximo uma vez a cada 10 minutos por navegador (não a cada abertura ou troca de mês do Painel). O avanço imediato ao concluir um item continua igual.
4. Conferir no banco, após publicar, que a leitura individual de situação deixou de aparecer entre as mais frequentes.

## Detalhes técnicos
- `src/lib/workflowExecutor.ts`: nova função `lerStatusItensEmLote(rows)` agrupando por `item_tipo`, com `.in("id", lote)` em blocos de 200; `sincronizarWorkflowsPorItens` usa o mapa id→status.
- `src/hooks/useWorkflows.ts` (linha ~672): trava por `localStorage` com timestamp (10 min) e controle de execução em andamento para evitar chamadas sobrepostas.
- Sem migração e sem mudança de permissões.
- Registrar a regra no AGENTS.md (sincronização de workflows em lote e com intervalo mínimo).
