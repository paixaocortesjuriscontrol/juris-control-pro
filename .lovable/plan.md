# Corrigir a fila do Acompanhamento Especial

## Objetivo

Fazer a verificação diária alcançar todos os processos marcados, sem repetir consultas no mesmo processo, mantendo de segunda a sexta e o acionamento manual livre em qualquer dia.

## O que foi conferido

- 669 processos marcados, todos em "1 vez por dia".
- Em 16/12/2026: 1.417 consultas à Judit, mas só 327 processos verificados; 323 sem nenhuma tentativa (284 parados desde 26/11/2026) e 15 nunca verificados.
- 867 consultas do dia foram repetições em 7 processos que a Judit devolve sem dados (até 203 no mesmo processo).
- Processos verificados depois das 11h voltam a ser consultados a cada 3 minutos até as 14h (42 a 60 consultas em quatro deles).
- Cada rodada consulta poucos processos e percorre a lista sempre na mesma ordem; quem falha continua no começo da fila e ocupa a vez dos demais.

## Como vai funcionar

1. **Uma consulta por período.** Cada processo é consultado uma única vez em cada período a que tem direito (manhã para 1 vez por dia; manhã e fim da tarde para 2; os três para 3), não importa a hora em que a fila chegou nele.
2. **Sem dados na Judit: uma tentativa por dia.** O processo sai da fila até o próximo dia útil e aparece no aviso de falhas, para a equipe conferir o número.
3. **Falha passageira** (tempo esgotado, serviço fora do ar, franquia esgotada): até 3 tentativas no dia, com pelo menos 1 hora entre elas.
4. **Fila por espera.** Quem está há mais tempo sem tentativa vai primeiro, então nenhum processo fica preso atrás de outro.
5. **Aviso de atraso.** O aviso diário de falhas aos administradores passa a informar quantos processos estão há mais de 2 dias úteis sem verificação, com a lista.
6. **Fim de semana.** Continua sem rodada automática; o acionamento manual segue liberado.

## Recuperação dos processos parados

- No primeiro dia útil após a correção, a fila passa por todos os 669; a capacidade diária atual (cerca de 1.400 consultas) comporta isso sem mudar os horários.
- As movimentações encontradas nos 338 processos atrasados são gravadas normalmente. Pela regra atual de cada coordenação, só as que estão dentro da janela de aviso (7 dias por padrão) geram e-mail; as mais antigas ficam registradas sem aviso.
- Para não perder nada do período parado, entrego uma planilha com as movimentações encontradas nesses processos desde 26/11/2026, por coordenação.

## Passos

1. Guardar a hora da última tentativa de cada processo, com ou sem resposta (campo novo no processo).
2. Reescrever a regra de escolha da fila em uma função própria, com testes: uma consulta por período, sem dados uma vez por dia, falha passageira até 3 vezes, ordem por espera.
3. Aplicar a regra na verificação automática; a verificação manual de um processo continua consultando sempre.
4. Acrescentar o resumo de atrasados ao aviso de falhas.
5. Implantar e acompanhar a primeira rodada real: conferir que nenhum processo recebe mais de uma consulta no período, que os 7 sem dados recebem só uma tentativa e que os parados começam a ser verificados.
6. Depois da primeira passagem completa, gerar a planilha das movimentações do período parado e a lista dos processos sem dados na Judit.

## Fora do plano

- Horários e dias dos agendamentos.
- Custos e valores da tela Consumo Judit.
- Busca em tribunais superiores.

## Detalhes técnicos

- Migração: `processos.acompanhamento_ultima_tentativa_em timestamptz` e `processos.acompanhamento_tentativas_dia smallint NOT NULL DEFAULT 0` (zerado quando a data BRT muda), com índice parcial em `acompanhamento_especial = true`.
- `supabase/functions/judit-acompanhamento-especial/fila.ts` (novo): `periodoDaHora(horaBrt)` (10–13 → 10, 14–17 → 14, 18+ → 18) e `decidirConsulta({ freq, slot, ultimaChecagem, ultimaTentativa, tentativasDia, ultimoErro, agora })`, substituindo as condições das linhas 620–627 de `index.ts`, em que `ultHora === slot` só casava com consultas feitas na própria hora cheia. `fila.test.ts` cobre: consulta às 11h não repete às 11h03; frequência 1 não roda às 14h/18h; sem dados não repete no dia; falha passageira repete após 1 hora e para na terceira; manual sempre consulta.
- Seleção ordenada por `acompanhamento_ultima_tentativa_em ASC NULLS FIRST`; a tentativa é gravada antes do retorno de erro (hoje a linha 757 retorna sem marcar nada).
- "Sem dados" = mensagem `sem dados na Judit` ou erro de CNJ inválido; demais erros contam como passageiros.
- Limites por rodada (`MAX_CONSULTAS_POR_INVOCACAO`, `BUDGET_MS`) e agendamentos (`* * 1-5`) inalterados.
- Regra registrada em `supabase/functions/judit-acompanhamento-especial/AGENTS.md`; sem mudança de tela, portanto sem publicação.

## Ponto a confirmar na aprovação

- Movimentações do período parado que estão fora da janela de aviso ficam só na planilha, sem e-mail retroativo.
