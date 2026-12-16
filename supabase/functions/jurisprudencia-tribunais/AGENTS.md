# Jurisprudência — demais tribunais

- TST stays in `jurisprudencia-tst`; this function serves only other courts with independent cache, AI history and process links.
- STF, TRF4 and TRF2 are enabled because their official public searches and full-text pages were exercised successfully.
- STJ is not enabled: SCON returned a Cloudflare access challenge and the official open-data CKAN portal exposes bulk files without decision-level search. TSE, STM, JT and TRF3 also returned access denials; TRFs 1, 5 and 6 did not resolve the tested official hosts, and CJF timed out. Never bypass captcha, login or access controls; enable another court only after a new public endpoint passes real search and full-text checks.
- TRF4 and TRF2 share `eproc.ts` with per-court configuration: public session, form fields and pagination; decode ISO-8859-1 responses, keep the official full-text URL and convert returned HTML to safe text before caching.
- Each court has an isolated adapter returning the common decision contract in `tipos.ts`; a court enters `listas` and the UI only after real search and full-text checks pass.
- AI uses only the office Gemini adapter and may cite IDs returned by the official search whose full text was actually recovered; failed reads are reported and excluded from the material. STF class/number references are checked against recovered metadata; references found only in votes need explicit quotation context.
- The AI full-text reader receives the search decision and merges its verified metadata into fresh or cached results, so eproc relator, body, dates, type and ementa are never replaced by a degraded ID-only cache record.
- No scheduled crawling. Full text is fetched on demand and cached for 30 days in `jurisprudencia_tribunais_cache`.
