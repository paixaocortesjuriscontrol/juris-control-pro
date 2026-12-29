# Seletores de processos e responsáveis no parcelamento

## Diagnóstico conferido

- No formulário **Novo parcelamento**, em `src/components/agenda/GerarParcelasDialog.tsx`, os processos aparecem como uma lista aberta de linhas e os responsáveis/envolvidos como uma grade aberta de duas colunas. Isso deixa o painel lateral muito comprido.
- O formulário já grava vários processos em `processoIds` e várias pessoas em `formData.participantes_ids`; a melhoria pode ser somente de apresentação, sem mudar a gravação.
- Já existe `src/components/shared/PeoplePicker.tsx`, com lista suspensa, busca, filtro por coordenação, seleção múltipla, etiquetas dos selecionados e proteção das pessoas obrigatórias.

## Objetivo

Deixar **Vincular Processos** e **Responsáveis ou envolvidos** como campos compactos de seleção: o usuário abre a lista, pesquisa, escolhe um ou mais itens e vê apenas os selecionados no formulário.

## Alterações

1. **Processos em lista de seleção**
   - Substituir a lista aberta por um campo **Selecionar processos**, que abre uma lista suspensa dentro do painel lateral.
   - Manter dentro da lista o filtro por coordenação e a busca por número ou partes.
   - Mostrar número e partes de cada processo na lista; permitir marcar vários sem fechar a seleção a cada escolha.
   - Mostrar os processos escolhidos como etiquetas compactas, com o número e botão para remover; não repetir a lista completa no formulário.
   - Quando o parcelamento for aberto a partir da ficha de um processo, manter esse processo fixo e não exibir o seletor, como acontece hoje.
   - Manter o vínculo opcional e preservar os processos já gravados ao editar um parcelamento.

2. **Responsáveis e envolvidos em lista de seleção**
   - Substituir a grade aberta de pessoas pelo `PeoplePicker` já existente.
   - Abrir a lista com busca por nome e filtro por coordenação, usando inicialmente a coordenação do parcelamento quando disponível.
   - Mostrar as pessoas escolhidas como etiquetas com remoção individual.
   - Manter coordenadores/responsáveis fixos protegidos contra remoção.
   - Manter a exigência de pelo menos um responsável ou envolvido antes de salvar; não acrescentar pessoas automaticamente além das regras fixas já existentes.

3. **Comportamento preservado**
   - Não alterar datas, valores, quantidade de parcelas, recorrência, lembretes, anexos, notificações, permissões ou consultas ao banco.
   - Não criar nem modificar registros reais durante os testes.
   - Garantir que as listas suspensas funcionem sobre o painel lateral direito, com rolagem própria, teclado e fechamento por Escape.
   - Limitar esta alteração ao formulário de criar/editar parcelamento; outras telas não serão modificadas nesta etapa.

## Validação

- Testar no navegador, com dados simulados:
  - o formulário abre sem as listas extensas;
  - é possível buscar e selecionar dois processos, remover um e manter o outro;
  - o filtro de coordenação restringe os processos e as pessoas;
  - é possível buscar, selecionar e remover responsáveis/envolvidos;
  - pessoas fixas não podem ser removidas;
  - salvar sem nenhuma pessoa continua mostrando a validação;
  - ao editar, os processos e as pessoas já vinculados aparecem selecionados;
  - ao abrir pela ficha do processo, o processo fixo continua aparecendo sem o seletor;
  - a gravação simulada envia os mesmos IDs de processos e participantes que o formulário atual enviaria.
- Conferir a compilação, registrar a alteração na próxima versão e atualizar o manual do sistema.

## Detalhes técnicos

- `src/components/agenda/GerarParcelasDialog.tsx`: trocar os dois blocos visuais, reutilizando os estados e a gravação atuais; remover somente os estados e filtros que deixarem de ser usados.
- `src/components/shared/PeoplePicker.tsx`: reutilizar o seletor existente, passando `selectedIds`, `onChange`, `coordenacaoId` e `lockedIds`; ajustar somente se for necessário para caber no painel lateral.
- Criar `src/components/shared/ProcessoPicker.tsx` com `Popover` + `Command`, seleção múltipla, etiquetas dos selecionados e busca no banco com o filtro de coordenação e o limite atuais.
- Na busca de processos feita no banco, desligar a filtragem interna duplicada do `Command` para não esconder resultados válidos.
- Nenhuma migração ou alteração de dados no Supabase.

## Resultado esperado

O formulário de parcelamento ficará curto e organizado: processos e pessoas só aparecem em uma lista suspensa quando o usuário quiser escolher, e os selecionados ficam visíveis em etiquetas compactas até salvar.
