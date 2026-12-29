# Limite de 10 linhas por dia no calendário

## Diagnóstico conferido

- O limite atual é `MAX_ITENS_VISIVEIS_DIA = 5`, em `src/lib/comentariosCalendario.ts`.
- Em `src/pages/PainelControle.tsx`, o calendário aplica esse corte somente aos itens principais: `itens.slice(0, MAX_VISIBLE)`.
- As atividades internas do dia são desenhadas depois, com `atividadesDia.map(...)`, sem qualquer corte. Por isso, com “Todas as coordenações”, um dia pode ultrapassar 5 linhas.
- O “+N mais” também considera somente os itens principais excedentes, sem contar as atividades internas ocultas ou exibidas.
- Não há uma regra de permissão diferente para o administrador. Com uma coordenação, o menor volume costuma deixar o dia dentro do limite; com todas, as atividades internas e o volume maior deixam a falha visível.
- O painel lateral do dia já recebe as listas completas e deve continuar mostrando tudo, sem limite.

## Ajuste

1. Alterar o limite do calendário de 5 para **10 linhas por dia**, para qualquer seleção de coordenação, inclusive “Todas as coordenações”.
2. Aplicar o limite ao conjunto de **itens principais + atividades internas**, e não somente aos itens principais.
3. Preservar a ordem atual: primeiro os itens principais, já ordenados com pendentes antes dos concluídos; depois as atividades internas, até completar as 10 linhas.
4. Fazer o “+N mais” representar o total de linhas que ficaram ocultas, somando os dois grupos. O clique continuará abrindo o painel lateral com o dia completo.
5. Manter a consulta de comentários alinhada aos itens principais realmente visíveis na grade, sem consultar itens ocultos nem perder os balões dos itens exibidos.
6. Não alterar registros, datas, filtros, permissões, contagens dos cartões, modo Lista nem o conteúdo do painel lateral do dia.

## Validação

- Atualizar os testes existentes de seleção dos itens visíveis, que hoje esperam cinco, para esperar dez.
- Acrescentar testes da regra combinada:
  - 12 itens principais e 4 atividades internas: 10 linhas visíveis e “+6 mais”.
  - 6 itens principais e 6 atividades internas: 6 itens + 4 atividades visíveis e “+2 mais”.
  - 3 itens principais e 2 atividades internas: tudo visível, sem “+N mais”.
  - Dia somente com atividades internas: no máximo 10 linhas e contagem correta das ocultas.
- Conferir no navegador, com dados simulados de administrador, uma coordenação e “Todas as coordenações”: nenhum dia pode ultrapassar 10 linhas; o contador deve fechar com o total; o painel lateral deve continuar completo.
- Conferir a compilação e registrar a alteração na versão e no manual do sistema.

## Detalhes técnicos

- `src/lib/comentariosCalendario.ts`: elevar a constante para 10 e concentrar uma regra pura de seleção das linhas do dia, reutilizável pelos testes.
- `src/lib/comentariosCalendario.test.ts`: atualizar os testes do limite e cobrir a combinação com atividades internas.
- `src/pages/PainelControle.tsx`: substituir o corte separado de `visiveis` e a renderização integral de `atividadesDia` pela seleção combinada; calcular `extras` a partir do total real dos dois grupos.
- Manter `selecionarItensVisiveisCalendario` para a consulta de comentários, agora com o mesmo limite de 10 usado pela grade.

## Resultado esperado

O calendário mostrará no máximo 10 linhas por dia em qualquer escopo. O que não couber ficará resumido no “+N mais”, com a contagem correta, e continuará acessível no painel lateral do dia.
