# Process task details

- Clicking an existing task or deadline uses `FichaTarefaProcesso`, which adapts the clicked record/occurrence to the same wide `ItemCalendarioResponsabilidade` drawer as the control panel; creation keeps `NovoItemPanel` so the process list remains behind the details and scheduling behavior stays unchanged.
- Process task lists share `carregarResponsaveisTarefas` to read all responsible links plus the legacy responsible ID in batches; names come from `profiles_basic`, preserving screen scope and avoiding per-row queries.
- The case-file demand lists (Tarefa, Prazo, Parc. Recor.) read names through `nomesResponsaveisDeLinha`, which prefers the consolidated `responsaveis_nomes` and falls back to the legacy `responsavel.nome`, so a card never shows only one of several responsible people.
- After saving through the process task drawer, await `invalidarItensAgenda` to refresh process and agenda lists together.- "Incluir-me como responsável" (in `SelecionarResponsaveisProcesso`) adds the user and their coordination as an extra responsible coordination, never changing the main one, so other teams can find and follow the process.
