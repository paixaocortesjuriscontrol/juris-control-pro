# Cartões do Painel de Controle mais rápidos

## O que o banco mostrou (conferido)
- Os cartões contam os itens da agenda do mês. Essa busca já é rápida: média de 0,15 s por parte (`get_agenda_escritorio` e `get_agenda_pessoal`), e os índices que ela usa já existem. Um índice novo não traria ganho.
- O Painel ainda dispara `get_painel_totais` enquanto a agenda carrega, mas o resultado não aparece mais nos cartões, porque foi desligado quando os cartões passaram a seguir a lista. Uma busca desse tipo leva em média 2,3 s, com pico de 7,9 s, e ocupa o banco à toa justamente nessa hora. Vou confirmar que é essa a função antes de mexer.

## O que fazer (sem mudar nenhum número)
1. Parar de chamar `get_painel_totais` no Painel, porque o resultado não é usado. Os cartões continuam contando exatamente a lista.
2. Medir antes e depois, com o Dr. Jhonatan e a Geovana Farias na visão Escritório: o tempo até os cartões perderem o "…" e o número final de cada cartão, que precisa ser igual.
3. Se ainda ficar lento, analisar a busca de cada parte da agenda (EXPLAIN) e só então criar um índice específico, se o plano de execução apontar falta de um.

## Detalhes técnicos
- `src/pages/PainelControle.tsx`: remover `usePainelTotais(...)` e `semFiltrosExtras`, e manter `totalCard` só com `n` e o indicador "…".
- Nenhuma mudança no banco nesta etapa.
