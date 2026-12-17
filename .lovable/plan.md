# Economia de consultas no Acompanhamento Especial

## Objetivo

Parar de consultar todo dia os processos que estão parados, para o Acompanhamento Especial caber na franquia mensal da Judit (14.285 consultas), sem perder movimentações.

## Regra escolhida

- Processo que teve movimentação nos últimos **5 dias úteis**: consulta **todo dia útil** (como hoje).
- Processo parado há mais de 5 dias úteis: consulta **a cada 2 dias úteis**.
- Assim que aparece uma movimentação nova, o processo volta para a consulta diária por mais 5 dias úteis.
- Processo recém-marcado: consulta diária nos primeiros 5 dias úteis, mesmo sem movimentação.
- Processo em que a Judit nunca encontrou movimentação: a cada 2 dias úteis.

Resultado esperado pela simulação com o histórico de 01/09 a 19/11/2026: cerca de **8.850 consultas por mês** em vez de 14.700, com 83,5% das movimentações vistas no mesmo prazo de hoje e o restante com **1 dia útil de atraso no máximo**.

## O que não muda

- O acionamento manual (botão na ficha) continua consultando na hora, em qualquer dia, inclusive fim de semana.
- Fim de semana continua sem rodada automática.
- As regras criadas hoje continuam valendo: "sem dados" uma vez por dia, falha passageira até 3 vezes com 1 hora entre elas, fila ordenada por quem espera há mais tempo.
- Processos com consulta em tribunais superiores seguem a mesma regra (os números relacionados acompanham o processo principal).
- E-mails e alertas de movimentação nova saem do mesmo jeito.
- Nenhuma tabela ou coluna nova: a regra usa as datas que o sistema já guarda em cada processo (última movimentação, última verificação e data em que foi marcado).

## Passos

1. Incluir na regra da fila a decisão "movimentou nos últimos 5 dias úteis → hoje; senão → só se a última verificação foi há 2 dias úteis ou mais".
2. Registrar no resumo de cada rodada quantos processos foram pulados por estarem parados, para dar para conferir a economia.
3. Ajustar o aviso diário de processos atrasados: passa a avisar só quem está há mais de **4 dias úteis** sem verificação (hoje são 2), para não acusar como atraso o espaçamento normal.
4. Mostrar na ficha do processo, junto ao Acompanhamento Especial, a frase "Parado há mais de 5 dias úteis: verificado a cada 2 dias úteis" quando for o caso, para o advogado saber o ritmo.
5. Testes automáticos da regra: movimentou ontem (consulta), parado e verificado ontem (pula), parado e verificado há 2 dias úteis (consulta), recém-marcado (consulta), virada de sexta para segunda, acionamento manual (sempre consulta).
6. Colocar a função no ar e conferir a primeira rodada: quantos consultados, quantos pulados, nenhuma repetição.
7. Registrar a regra na memória do projeto e no manual da versão.

## Franquia na tela Consumo Judit

8. Alterar o limite mensal da tela de **4.000 para 14.285 consultas** (valor de R$ 3.000 mantido), para o percentual da tela bater com o plano contratado.
9. Na mesma tela, separar o total do mês em "com resposta" e "sem dados", porque só a soma não permite comparar com o aviso da Judit.

## Situação de dezembro/2026 (conferida em 17/12/2026)

- Aviso da Judit: 71% da franquia, cerca de 10.140 consultas.
- Registros do sistema no mês: 7.987 consultas com resposta e 9.904 tentativas "sem dados" (repetidas em 28 processos).
- Se todas as repetidas tivessem sido cobradas, o aviso estaria perto de 125%; se nenhuma, perto de 56%. O número da Judit fica no meio, então só o extrato dela diz exatamente o que foi cobrado.
- Restam 10 dias úteis no mês. Na regra atual seriam cerca de 6.700 consultas a mais (estoura, perto de 118%); na regra nova, cerca de 4.000 (fecha perto de 99%). Por isso a regra deve entrar no ar ainda hoje.

## Conferência depois de 5 dias úteis

Comparar o número real de consultas com a previsão (cerca de 400 por dia útil) e listar as movimentações que chegaram com atraso, para confirmar que nenhuma passou de 1 dia útil.

## Detalhes técnicos

- `supabase/functions/judit-acompanhamento-especial/fila.ts`: nova função pura `devidoHoje({ ultimoStep, ativadoEm, ultimaChecagem, agora })` usando contagem de dias úteis (reaproveita `limiteDiasUteis`); constantes `DIAS_UTEIS_DIARIA = 5` e `INTERVALO_PARADO_DIAS_UTEIS = 2`. `decidirConsulta` chama essa função só no modo automático, depois do tratamento de falha pendente; motivo `parado-espacado`.
- `index.ts`: passar `acompanhamento_ultimo_step_date` e `acompanhamento_ativado_em` (já selecionados) para a decisão; somar `pulados_parados` em `execucoes_acompanhamento_especial.detalhes`; limite do aviso de atrasados de 2 para 4 dias úteis.
- `fila_test.ts`: casos do passo 5.
- Ficha: texto em `ProcessoVisaoGeralForm.tsx`, calculado no navegador a partir de `acompanhamento_ultimo_step_date`.
- `config_judit_franquia.limite_consultas`: 4000 → 14285 (alteração de dado, sem mudança de estrutura); cartão de totais em `ConsumoJudit.tsx` separando `status = sucesso` de "sem dados".
- Sem migração. Feriados não entram na contagem de dias úteis (só fins de semana), igual ao restante da fila.

## Ideias opcionais

- Aviso aos administradores quando o mês atingir 80% da franquia.
- Terceira faixa (semanal) para processos parados há mais de 3 meses, que baixaria o total para perto de 7.500 por mês.
