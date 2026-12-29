# monitor-servidor

- Busca Geral queries the DJEN API by `texto` and also by the dedicated fields (`consultasExtrasGeral` in `engines/geralConsultas.js`: `nomeAdvogado`, `nomeParte`, or `numeroProcesso` for numeric terms), because `texto` only reaches the publication body; Parte and Advogado keep a single query.
- Code here runs on the VPS under PM2 and only changes there after the server is updated and restarted; bump `ENGINE_VERSION` in `engines/paralela.js` on behaviour changes so the `paralela.start` log shows which version ran.
