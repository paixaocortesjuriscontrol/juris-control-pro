# Pautas TST

- Pautas de Julgamento render as an Excel-like grid (`PlanilhaPautas`) whose columns, colors and day separators come only from `src/lib/planilhaPautas.ts`, shared with `exportarPlanilhaPautas`, so screen and downloaded file never diverge; tab membership is `pautas_tst.aba_planilha` and per-cell fills live in `cores_celulas`.
- Empty `pautas_tst.data_publicacao` (PUB) is filled from the linked publication date (BRT) by trigger `trg_pautas_tst_padrao`; typed dates are never overwritten.
