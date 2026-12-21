# Lista do Painel: escolher a que data o dia se refere

## A reclamação procede

Conferi a tela e os dados da Jéssica Alves (Coordenação Dra. Beatriz Costa) para 03/12/2026:

- O campo de data no alto da Lista mostra somente o que **vence** naquele dia (data limite).
- O botãozinho ao lado de "Limite" (Pub. / Limite / Fatal) **só muda a ordem** das linhas; ele não troca a data usada na busca. O nome e o lugar dele dão a entender o contrário.
- A Jéssica tem 18 prazos com **data-base 03/12/2026** e cadastrou 79 atividades **no dia 03/12/2026**. Nenhum dos 18 vence em 03/12 (vencem entre 04/12 e 17/12), por isso nenhum aparece quando ela escolhe o dia 3. Dos 79 cadastrados no dia, só 10 vencem no próprio dia.
- 4 desses 18 prazos estão sem processo vinculado, que é o caso que o Felipe mandou e ela não consegue localizar.
- O filtro "Data da publicação" que existe em Filtros usa a publicação vinculada, não a data-base digitada no prazo, então também não resolve.

Nada foi apagado: os prazos existem, só não há como chegar a eles pela data-base ou pelo dia do cadastro.

## O que muda

1. **Seletor "Mostrar por" ao lado da data da Lista**, com quatro opções:
   - Data limite (como é hoje, continua sendo o padrão)
   - Data fatal
   - Data-base (a data usada para contar o prazo)
   - Data do cadastro (dia em que a atividade foi criada, horário de Brasília)

   A data escolhida passa a valer para a opção marcada. As setas de dia anterior/próximo e o "Hoje" continuam iguais.

2. **Chip "Cadastradas por mim"** ao lado do seletor, para a pessoa ver só o que ela mesma criou naquele dia. Desligado por padrão.

3. **Chip "Sem processo"** no mesmo lugar, para achar rápido os prazos sem vínculo e conferir com o controle paralelo.

4. **Busca própria para Data-base e Data do cadastro**: como esses prazos vencem em outros dias (às vezes em outro mês), a lista busca direto pelo dia escolhido em vez de depender do mês carregado na agenda. Respeita as mesmas permissões e a mesma coordenação da Lista atual.

5. **Botão de ordem mais claro**: o botão ao lado de "Limite" passa a dizer "Ordem: Publicação ↑" (e as demais), com dica "Só muda a ordem das linhas", para não ser confundido com filtro.

6. **Coluna de apoio**: quando "Mostrar por" estiver em Data-base ou Data do cadastro, a linha mostra essa data junto da Limite, para conferência.

7. Os demais filtros (situação, responsáveis, tipo, etiquetas, busca de atividade) continuam valendo em cima do resultado, e os chips de atividades do topo passam a contar o que está na lista exibida.

## Fora do pedido

- Nenhuma alteração no banco, nas permissões ou nos prazos cadastrados.
- Calendário, Kanban, Equipe e Minhas Responsabilidades não mudam.
- Nenhum prazo é vinculado a processo automaticamente.

## Conferência

- Testes da regra "cai no dia" para as quatro opções, incluindo cadastro perto da meia-noite em horário de Brasília.
- Comparar no banco: Data-base 03/12/2026 + "Cadastradas por mim" da Jéssica deve dar 18 (4 sem processo); Data do cadastro 03/12/2026 deve dar 79.
- Versão e capítulo no manual.

## Detalhes técnicos

- `src/lib/atividadesDaAgenda.ts`: `dataDoItemNaAgenda`/`itemCaiNoDia` recebem a referência (`limite | fatal | base | cadastro`); `cadastro` usa `diaBrt(created_at)`; `base` usa `data_base` (só tarefas/prazos têm).
- `src/pages/PainelControle.tsx`: estado de sessão `referenciaDiaLista`, `soCadastradasPorMim`, `soSemProcesso`; para `base`/`cadastro`, uma `useQuery` dedicada (chave `painel-lista-dia-ref`) lê `tarefas` por `data_base = dia` ou `created_at` na janela BRT do dia (e, no cadastro, também eventos e audiências), paginada, mesma seleção de colunas da agenda e escopo de coordenação da Lista; RLS garante a visibilidade. Sem listas de IDs na URL.
- `src/components/lista/ListaAtividadesView.tsx`: rótulo/tooltip do botão de ordem e data de apoio na linha.
- Testes em `src/lib/atividadesDaAgenda.test.ts`.
