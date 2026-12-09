# Pautas TST

- Pautas de Julgamento render as an Excel-like grid (`PlanilhaPautas`) whose columns, colors and day separators come only from `src/lib/planilhaPautas.ts`, shared with `exportarPlanilhaPautas`, so screen and downloaded file never diverge; tab membership is `pautas_tst.aba_planilha` and per-cell fills live in `cores_celulas`.
- Empty `pautas_tst.data_publicacao` (PUB) is filled from the linked publication date (BRT) by trigger `trg_pautas_tst_padrao`; typed dates are never overwritten.
- Each team's spreadsheet is its own dataset in `pautas_tst.planilha_equipe` (tatiana default, priscila); tabs/columns come from `abasDaEquipe`/`colunasDaAba(aba, equipe)` and every Tatiana query filters `planilha_equipe = tatiana`, so the two never mix. Priscila rows are replaced as a whole by `lerPlanilhaPriscila` ("Atualizar com a planilha da equipe"), loaded by PUB month.
- DJEN-origin pautas pick their team planilha via SQL `equipe_da_pauta` (subject first, then TRT region) in `trg_pautas_tst_padrao` on insert, mirrored by `src/lib/divisaoEquipesPautas.ts` for the explanation panel; Priscila spreadsheet reloads delete only `origem = planilha` so DJEN rows survive.
