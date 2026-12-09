# Usar o prompt anexado no "Pergunte à IA" da Jurisprudência TST

## O que muda para o advogado
- A resposta passa a seguir o prompt enviado: começa com "Consultei o Juris Control", traz a tese do órgão, os precedentes (mais recentes primeiro, com relator, data, resultado e link da íntegra), os pontos em aberto, a "Ressalva sobre a pesquisa" e o "Se quiser, posso...".
- A resposta aparece formatada na tela (títulos, listas, negrito, links clicáveis) e sai igual na exportação para Word e no histórico.
- Novo campo opcional "Cliente e polo" acima da pergunta (ex.: "Santander – reclamado"). Se ficar vazio, a IA mostra o efeito para cada parte.
- O nome do advogado e a data de hoje (horário de Brasília) entram sozinhos.
- Continua começando pela SDI-1, como a Dra. Renata pediu.

## Como fica a pesquisa
1. A IA monta as buscas a partir da pergunta (órgão, tema, sinônimos do vocabulário do TST), como o prompt manda.
2. O sistema roda as buscas no TST (por relevância e por data), lê a íntegra dos mais recentes e relevantes e anota o que cada busca trouxe, o que falhou e o que não abriu.
3. O prompt anexado, sem cortes, vai como instrução da IA, junto com os acórdãos lidos e esse resumo das buscas, que alimenta a Ressalva.
4. Proteção mantida: qualquer número de processo ou link na resposta que não veio da pesquisa real é retirado, e a tela avisa.

## Detalhes técnicos
- `supabase/functions/jurisprudencia-tst/prompt_pesquisa.ts`: texto do prompt como constante; `montarPrompt({dataAtual, dataCorte, advogado, clientePolo})` substitui `{{...}}` (data de corte = "consulta direta ao TST em dd/mm/aaaa").
- `consultaIa`: etapa final deixa o `json_schema` e pede Markdown; nome do advogado vem de `profiles_basic`; recebe `cliente_polo`; envia o log das buscas.
- `filtrarCitacoes` ganha versão para Markdown (`ia.ts`): confere números CNJ/classe e URLs contra os registros retornados; teste em `ia_test.ts`.
- `jurisprudencia_tst_consultas_ia`: resposta salva em coluna de texto já existente ou nova coluna `resposta_md` (migração só se faltar); consultas antigas continuam abrindo no formato antigo.
- `ConsultaIaTst.tsx`: campo "Cliente e polo", renderização Markdown, exportação Word a partir do Markdown.
- Modelo continua OpenAI direto `gpt-4o-mini` (regra do projeto).
- Atualizar `AGENTS.md` da função.

## Ideias opcionais
- Usar um modelo mais forte (gpt-4o) só nesta etapa final, pelo tamanho do prompt e dos acórdãos — custo maior por consulta.
- Perguntas de acompanhamento na mesma consulta ("quem foi o relator?").
