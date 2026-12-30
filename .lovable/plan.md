# Comparação Kurier × Teste dentro do fluxo normal do DJEN Servidor

## O que aconteceu (conferido no banco em 30/12/2026, 09:43 de Brasília)

- A retomada não veio da rotina agendada. Em 29/12, depois de ligar os 25 termos restantes da Coordenação Teste, foram colocadas na fila **9 buscas avulsas de dias anteriores** (17/12 a 29/12) só para alimentar a comparação.
- Cada uma levou cerca de 2 horas. Elas ocuparam a fila das 12:10 de 29/12 até as 09:20 de 30/12.
- A busca avulsa de 22/12 ficou 10 minutos sem sinal às 20:20 de 29/12. A rotina de vigilância marcou como falha e **criou sozinha uma nova tentativa** — a "retomada" que apareceu na tela às 09:20.
- Efeito colateral: a busca agendada das 17:15 de 29/12 só rodou às 07:14 de 30/12, e as das 23:30 (repescagem de 28/12) e 04:30 de 30/12 ficaram paradas na fila. As três (retomada + duas agendadas) foram canceladas às 09:42 de 30/12.
- Os 39 termos da Coordenação Teste **já participam** das buscas agendadas (04:30, 10:00, 17:15 e 23:30): a busca agendada lê todos os termos ativos, sem separar coordenação. A comparação também já roda sozinha, de segunda a sexta, até 15 minutos depois de cada busca do DJEN Servidor ou do Kurier.

## O que muda

1. **Comparação só com o fluxo normal**
   - Não enfileirar mais buscas avulsas de dias anteriores para a comparação. Ela passa a usar apenas o que as quatro buscas agendadas do dia trouxerem.
   - O dia 22/12 fica incompleto para os 25 termos novos; os demais dias anteriores (17, 18, 21, 23, 24, 25, 28 e 29/12) já foram concluídos e continuam valendo.

2. **Busca agendada sempre na frente**
   - A fila passa a entregar primeiro as buscas agendadas e só depois as avulsas, para que nenhuma busca manual volte a atrasar os horários do escritório.

3. **Retomada automática só para busca agendada**
   - Busca avulsa que parar passa a apenas avisar os administradores, sem criar nova tentativa. A busca agendada continua com uma única retomada, como hoje.

4. **Conferência**
   - Acompanhar a busca das 10:00 de 30/12 e confirmar que ela inclui os termos da Teste e que a comparação é atualizada em seguida, sem nenhuma busca avulsa.
   - Conferir a duração: a busca das 10:00 de 29/12 levou 2h10 (em 28/12 levava 33 minutos), por causa dos 25 termos novos em Busca Geral e do limite de uso da API. Informar o tempo real após a execução.

## Decisão que fica com você

- A repescagem de 28/12 (todas as coordenações) e a busca das 04:30 de 30/12 foram canceladas. A das 04:30 é coberta pela das 10:00. A repescagem de 28/12 só volta se for pedida uma vez manualmente; o plano **não** a reenfileira sem a sua confirmação.

## Detalhes técnicos

- Migração 1 — `lease_proxima_execucao_servidor`: ordenar por `(coalesce((payload->>'manual')::boolean,false)) ASC, agendado_para ASC`, mantendo filtros e `FOR UPDATE SKIP LOCKED`.
- Migração 2 — `reaper_execucoes_servidor_travadas`: só chamar `enfileirar_execucao_servidor` quando o payload original não tiver `manual = true` nem `retomada_de`; ajustar o texto da notificação para o caso avulso. Finalização automática de itens 100% concluídos permanece igual.
- Nenhuma mudança em `pos_djen_servidor_gerar_tst`, `gerar_comparacao_kurier_teste`, termos, RLS ou no motor da VPS (não exige atualizar a Hostinger).
- Registrar a regra no `AGENTS.md` (fila: agendadas antes de avulsas; retomada só de agendadas) e na memória da comparação (sem buscas avulsas de dias anteriores).
- Verificação: consultas em `execucoes_servidor` e na tabela da comparação após a busca das 10:00; teste da ordem da fila em transação revertida.
