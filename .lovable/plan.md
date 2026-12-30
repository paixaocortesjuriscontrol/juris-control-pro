# Reduzir o tempo da busca do DJEN Servidor sem perder cobertura

## O que foi confirmado

- A busca agendada roda às 04:30, 10:00 e 17:15, mais a repescagem das 23:30.
- Cada termo do tipo geral faz três consultas por nome e tribunal (texto, parte e advogado).
- Os 39 termos da Coordenação Teste somam 107 nomes em 3.492 combinações de nome e tribunal, cerca de 10.500 consultas por busca. Todos os termos gerais das outras coordenações somados ficam abaixo de 2.000.
- A busca das 10:00 passou de 34 minutos (28/12) para 2h11 (29/12), com a mesma taxa de bloqueio do DJEN, cerca de 11%.
- A Teste existe só para a comparação com o Kurier; ninguém depende dela durante o expediente.

## O que muda

1. **Teste em um único horário**
   - A Coordenação Teste passa a rodar somente na busca das 04:30, com a Busca Geral completa (texto, parte e advogado), e na repescagem das 23:30.
   - Nas buscas das 10:00 e das 17:15 os termos da Teste ficam de fora. As demais coordenações continuam em todos os horários, sem nenhuma mudança.
   - Nenhum termo é desligado e nenhuma busca de dia passado é criada.

2. **Escolha na tela**
   - No cartão de horários do DJEN Servidor entra a opção "Coordenações em um único horário", onde o administrador escolhe a coordenação e o horário. Começa com a Teste às 04:30.
   - Buscas manuais pela tela continuam consultando tudo.

3. **Consulta repetida aproveitada**
   - Quando duas coordenações pedem o mesmo nome, no mesmo tribunal e no mesmo dia, o servidor faz a consulta uma vez e usa a resposta para as duas.

4. **Comparação Kurier × Teste**
   - Continua automática de segunda a sexta, usando o que a Teste coletou às 04:30 e na repescagem. A tela mostra o horário da última coleta da Teste.

## Resultado esperado

- Buscas das 10:00 e 17:15 voltam a cerca de 35 a 45 minutos.
- A busca das 04:30 fica mais longa (cerca de 2 horas) e termina antes do expediente.
- A cobertura da comparação não muda; apenas o horário em que a Teste coleta.

## Conferência

- Testes automáticos para: Teste fora das 10:00 e 17:15, presente às 04:30, na repescagem e nas buscas manuais; demais coordenações inalteradas; consulta repetida feita uma só vez.
- Depois da atualização, comparar a duração e o número de consultas da primeira busca das 10:00 com a de 29/12.
- Ainda não conferido: se a busca de 29/12 terminou com algum termo sem coleta; será verificado no primeiro passo.

## O que depende de você

- Atualizar a Hostinger e reiniciar o serviço do DJEN Servidor depois da entrega; até lá nada muda.
- Publicar a nova versão para a opção aparecer na tela.

## Detalhes técnicos

- Sem mudança de esquema: a regra fica em `configuracoes_monitoramento_servidor.metadata.coordenacoes_horario_unico` (`{ coordenacao_id: "04:30" }`) do tipo `djen_paralela_servidor`.
- `monitor-servidor/engines/paralela.js`: ao carregar os monitoramentos de uma execução com `slot_horario`, descartar os da coordenação restrita quando o horário for diferente; execuções com `payload.manual` ou `payload.repescagem` ignoram a regra. Registrar no log `paralela.start` quantos termos foram pulados. Subir `ENGINE_VERSION`.
- Cache por execução das respostas de `buscarPaginado`, com chave nos parâmetros da consulta (campo, valor, tribunal, dia), descartado ao fim da execução.
- `DjenServidorParalelaCard.tsx` / `HorariosDoDiaPicker.tsx`: seletor da coordenação e do horário, gravando no `metadata` existente.
- Função pura para a regra de horário, com testes em `monitor-servidor` (node:test).
- Registrar a decisão no `AGENTS.md` e na memória da Coordenação Teste.

## Ideias opcionais

- Reduzir os tribunais dos termos da Teste aos que o Kurier realmente acompanha.
- Rodar as consultas por parte e por advogado das outras coordenações em apenas dois horários do dia.
