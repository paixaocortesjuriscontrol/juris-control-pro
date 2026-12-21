# Comentários do calendário em duas etapas

## Situação confirmada

- O limite de cinco atividades por dia é somente visual: o calendário usa `slice(0, 5)` para desenhar as linhas.
- Sem filtro de comentários, o Painel consulta o resumo de todos os itens carregados, inclusive os que ficam escondidos atrás do indicador de atividades extras.
- Essa consulta começa depois que a agenda fica pronta; ela não impede a primeira exibição, mas adiciona trabalho ao banco logo em seguida.
- Ao abrir um dia, o painel lateral já faz sua própria consulta de comentários para todas as atividades daquele dia.

## Resultado esperado

- No calendário, sem o filtro **Com/Sem comentários**, consultar inicialmente somente as cinco atividades visíveis de cada dia.
- Ao abrir o dia, manter a consulta de todas as atividades no painel lateral, incluindo as que estavam escondidas.
- Com o filtro **Com** ou **Sem comentários**, continuar consultando todos os itens candidatos antes de filtrar, para não omitir nem classificar atividades incorretamente.
- Reduzir o trabalho da consulta de comentários sem alterar o carregamento das atividades, os demais indicadores, as permissões ou os dados.

## Alterações

1. **Separar o resumo usado pelo filtro do resumo usado pelos balões**
   - O filtro de comentários continuará usando o resumo geral e aguardando sua conclusão antes de montar a lista filtrada.
   - Sem esse filtro, o calendário deixará de pedir o resumo geral e usará um resumo apenas dos itens visíveis.

2. **Selecionar os itens visíveis sem duplicar consultas**
   - Reunir os cinco primeiros itens de cada dia já ordenado pelo Painel.
   - Remover duplicidades, inclusive quando um mesmo evento aparece em mais de um dia.
   - Passar somente essa seleção ao hook existente de comentários; os lotes continuam limitados a poucos pedidos simultâneos.
   - Manter o painel lateral do dia como está, reutilizando o mesmo hook para todas as atividades do dia aberto.

3. **Preservar as outras visões**
   - Lista, Kanban e Equipe continuam consultando apenas os itens que exibem.
   - As consultas de cobranças, origem de publicação e demais selos não serão alteradas.
   - Nenhuma tabela, função do banco, política de acesso ou configuração do Supabase será modificada.

4. **Registrar a mudança**
   - Atualizar a orientação técnica do Painel, a versão exibida no menu e o manual correspondente.

## Verificações

- Teste com mais de cinco atividades em um dia, confirmando que somente cinco entram na consulta inicial.
- Teste com até cinco atividades, confirmando que nenhuma fica de fora.
- Teste de evento apresentado em mais de um dia, confirmando que ele é consultado uma única vez na seleção inicial.
- Testes garantindo que **Com** e **Sem comentários** continuam exigindo o resumo completo e aguardando seu carregamento.
- Conferência de que o painel lateral continua recebendo todas as atividades do dia e que as demais visões não voltam a gerar a consulta geral duplicada.
- Executar os testes relacionados e a compilação. Sem acesso às telas autenticadas, registrar explicitamente que a conferência visual com dados reais não foi feita.

## Detalhes técnicos

- Ajustar `src/pages/PainelControle.tsx` para separar os dois usos do resumo de comentários.
- Criar um helper puro em `src/lib` para selecionar e deduplicar os cinco primeiros itens de cada dia, com testes ao lado dos testes existentes de indicadores.
- Atualizar `src/lib/consultaIndicadores.ts` e seus testes para que o resumo geral seja obrigatório pelo filtro, não simplesmente pela visão Calendário.
- Manter `src/hooks/useItensComComentarios.ts` e `src/components/painel/DiaAgendaLateral.tsx` sem mudanças de comportamento.
