# Prazo mensal só em dia útil

## Situação
Hoje a repetição "Mensalmente" sempre cai no mesmo dia do mês (ex.: dia 09), mesmo quando é sábado, domingo ou feriado. Não existe opção para ajustar.

## O que muda
- Nas telas de Prazo e Tarefa, quando a repetição for "Mensalmente", aparece a caixa **"Somente em dias úteis"**, com a escolha:
  - **Antecipar** para o dia útil anterior (padrão, igual à regra de prazos corridos do sistema), ou
  - **Adiar** para o próximo dia útil.
- Continua uma vez por mês. Ex.: dia 09/01/2027 é sábado → vai para sexta 08/01 (ou segunda 11/01, se escolher adiar).
- Considera fins de semana e os feriados da coordenação (quando ela usa feriados).
- Vale na agenda do Painel, Minhas Responsabilidades e na ficha do processo.
- O prazo da Katarine: depois de publicado, basta abrir, marcar a caixa e salvar. Se preferir, eu ajusto direto o prazo dela (preciso do título ou processo).

## Detalhes técnicos
- Guardar a opção sem mudar o banco: usar `recorrencia_rrule` (já existente em `tarefas`) com marcador, ex. `BYUTIL=ANTES|DEPOIS`. Confirmar antes se a coluna está livre nos registros mensais.
- Expansão: aplicar o ajuste em `expandirOcorrencias` (`src/utils/recorrencia.ts`) e nos dois laços de `useAgendaUnificada.ts` (linhas ~514 e ~1007), usando `anteciparParaDiaUtil` / próximo dia útil de `src/lib/feriados.ts`. O cursor mensal continua a partir da data original (dia 09), só a ocorrência exibida é deslocada, para não "escorregar" de mês a mês.
- UI em `PrazoDialog.tsx` e `NovaTarefaDialog.tsx` (inclui a prévia de datas).
- Teste: mensal no dia 09 de 2027 gera só dias úteis, uma por mês, antecipando e adiando.
- Versão do menu atualizada.
