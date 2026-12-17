# Acabar com a consulta dobrada no Acompanhamento Especial

## Causa confirmada

O Acompanhamento Especial é chamado por dois agendamentos:

- a rodada principal, às 10h00, 14h00 e 18h00 (dias úteis);
- a rodada de continuação, a cada 3 minutos das 10h às 19h59, que também cai em 10h00, 14h00 e 18h00.

Nesses três horários as duas começam no mesmo segundo. Em 17/12/2026 as duas iniciaram às 14h00min04s; cada uma pegou os mesmos processos do começo da fila e consultou a Judit antes de a outra marcar que já tinha consultado. Uma fez 7 consultas e a outra 6, sendo 6 processos repetidos. Não existe hoje nenhuma trava que impeça duas rodadas ao mesmo tempo.

Impacto: até 7 consultas dobradas em cada um dos três horários, cerca de 20 por dia útil e 400 a 450 por mês (perto de 3% da franquia).

## Correção

1. Deslocar a rodada de continuação para os minutos 1, 4, 7 … 58, de modo que nunca coincida com a rodada principal dos minutos 00. A quantidade de rodadas por dia continua a mesma (20 por hora, 200 por dia útil).
2. Trava de segurança na própria rotina: ao começar, se houver outra rodada automática ainda em andamento iniciada há menos de 2 minutos, a nova se encerra sem consultar nada e fica registrada como "pulada por rodada em andamento". O acionamento manual pela ficha não passa por essa trava.
3. Teste automático da decisão da trava (rodada em andamento recente → pula; antiga ou manual → segue).
4. Colocar no ar e conferir às 18h00 de 17/12/2026 e às 10h00 de 18/12/2026 que só uma rodada consultou e nenhum processo teve duas consultas no mesmo minuto.

## O que não muda

- Regra de economia (5 dias úteis diários, depois a cada 2), horários das rodadas principais, e-mails e alertas.
- Nada na tela; não precisa publicar.

## Detalhes técnicos

- Cron `acomp-especial-repescagem`: de `*/3 13-22 * * 1-5` para `1-58/3 13-22 * * 1-5` (via `cron.alter_job`, mesma frequência).
- `fila.ts`: função pura `deveCederRodada({ automatico, outrasEmExecucao, agora })` com janela de 2 minutos; `index.ts` consulta `execucoes_acompanhamento_especial` (`status = 'executando'`, `disparo = 'automatico'`) antes de inserir a própria linha e, cedendo, grava a execução como `concluido` com `detalhes.pulada = 'rodada-em-andamento'`.
- `fila_test.ts`: casos do passo 3. Regra registrada no `AGENTS.md` da função.
