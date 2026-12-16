# Jurisprudência — demais tribunais

- TST stays in `jurisprudencia-tst`; this function serves only other courts with independent cache, AI history and process links.
- Only STF is enabled because its official public search and full-text endpoint were exercised successfully. STJ is not enabled: SCON returned a Cloudflare access challenge and the official open-data CKAN portal exposes bulk files without decision-level search. Never bypass captcha, login or access controls.
- Each court has an isolated adapter returning the common decision contract in `tipos.ts`; a court enters `listas` and the UI only after real search and full-text checks pass.
- AI uses only the office Gemini adapter and may cite IDs returned by the official search whose full text was actually recovered; failed reads are reported and excluded from the material.
- No scheduled crawling. Full text is fetched on demand and cached for 30 days in `jurisprudencia_tribunais_cache`.
