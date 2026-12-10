# Mudar a data de um prazo recorrente e atualizar toda a série

## O que foi verificado
- O prazo "ATUALIZAR PLANILHA" (Coordenação Dr. Thomás) continua com a data limite em 09/12/2026, repetição mensal até 09/12/2027, em dias úteis (antecipar).
- A coordenação não tem nenhum bloqueio de mudança de datas.
- O histórico do prazo não registra nenhuma tentativa de mudar a data: a mudança nunca chegou a ser gravada. Hoje às 09h49 (BRT) só foi gravada a situação da ocorrência de 09/12.
- Na edição, a primeira vez que se clica em Salvar com uma data nova, o sistema não salva: ele só abre o quadro "Confirme as datas" no rodapé e um aviso no topo. Só grava quando a pessoa confirma. Se ela fecha o painel ou usa os botões de situação, a data nova se perde sem erro, que é o que a Katarine relatou.

## Correção
1. Reproduzir na tela: abrir o prazo pela agenda, mudar a data limite e salvar, para confirmar que é esse o ponto em que a mudança se perde.
2. Em prazo ou tarefa recorrente, trocar a confirmação escondida no rodapé por um quadro bem visível no topo do painel. Ele diz "As datas de todas as repetições serão alteradas: a partir de DD/MM, todo mês no dia X", com os botões **Confirmar e salvar** e **Voltar**.
3. Depois de salvar, mostrar "Datas da série atualizadas" e recarregar a agenda. A ocorrência de dezembro e as seguintes passam para o novo dia, respeitando a regra de dias úteis.
4. Se ela tentar fechar o painel com uma data alterada e ainda não salva, avisar que a mudança não foi gravada.
5. Teste: mudar a data inicial de uma série mensal de 09 para 08 (e para 10) muda todas as ocorrências seguintes.

## Detalhes técnicos
- `src/components/prazos/PrazoDialog.tsx` (e o mesmo fluxo em `NovaTarefaDialog.tsx`): `confirmacaoDatas` / `resumoDatas` devolve na primeira gravação. Mostrar o quadro no topo quando `recorrenciaTipo !== "nenhuma"` e gravar `data_vencimento`/`data_fatal` na série (o registro base é carregado por `id.split("::")[0]` em `EdicaoItemPanel`).
- Conferir se `expandirOcorrencias` ancora a série em `data_vencimento`. Se a `data_fatal` (18/12) for usada como teto, ela precisa acompanhar a mudança.
- Nenhuma mudança no banco nem no prazo dela por fora da tela.
