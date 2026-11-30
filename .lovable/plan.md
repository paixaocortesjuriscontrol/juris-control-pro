# Acompanhamento Especial só em dias úteis

## Situação atual (conferida)
- As três rodadas do dia (10h, 14h e 18h, horário de Brasília) estão programadas para todos os dias, inclusive sábado e domingo. A repescagem já roda só de segunda a sexta.
- No fim de semana a rotina quase não consulta: 14 a 21 consultas por dia (por exemplo, 21 no sábado 28/11 e 14 no domingo 29/11), contra cerca de 1.000 nos dias úteis. Mesmo assim, essas consultas entram na franquia e a rotina é disparada à toa.

## O que fazer
1. Mudar as três rodadas (10h, 14h e 18h) para rodar só de segunda a sexta, igual à repescagem.
2. A rodada de segunda às 10h já pega o que saiu no fim de semana, porque cada consulta busca a situação atual do processo.
3. Conferir na segunda seguinte, no painel da Judit, que sábado e domingo ficaram zerados.

## Detalhes técnicos
- Migração: `cron.alter_job` nos jobs `judit-acomp-especial-10brt`, `-14brt` e `-18brt`, trocando a agenda de `0 H * * *` para `0 H * * 1-5`. O comando de cada job não muda.
- Nenhuma mudança na tela nem na função.
