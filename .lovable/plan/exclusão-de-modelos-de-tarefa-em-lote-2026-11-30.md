# Exclusão de modelos de tarefa em lote

## Situação atual (conferida)
- Excluir um modelo hoje só o desativa (some da lista); nenhuma tarefa é apagada e as tarefas já criadas continuam com o mesmo título, pessoas e datas.
- Mesmo se o modelo fosse apagado de vez, a ligação das tarefas com ele só ficaria vazia; as tarefas não seriam excluídas.
- A lixeira exclui direto, sem pedir confirmação.

## O que muda
1. Caixa de seleção em cada modelo (só nos que a pessoa pode editar).
2. No topo de cada aba: "Selecionar todos" (dos modelos exibidos) e contador "X selecionados".
3. Botão "Excluir selecionados" abre confirmação: "Os modelos serão removidos. As tarefas já criadas não serão alteradas."
4. A lixeira individual também passa a pedir confirmação.
5. Ao trocar de aba, a seleção é limpa.

## Detalhes técnicos
- `src/pages/ModelosTitulo.tsx`: estado `Set<string>` de selecionados, `Checkbox`, `AlertDialog` de confirmação.
- `src/hooks/useModelosTitulo.ts`: nova `useDeleteModelosTitulo(ids[])` com `update({ ativo:false }).in("id", lote)` em lotes de 200, conferindo as linhas retornadas (RLS) e avisando quantos não puderam ser removidos.
- Sem mudança no banco; tarefas intocadas.
