# Pesquisa de jurisprudência com IA (estilo IAJUS)

## Objetivo
Na tela Jurisprudência TST, uma nova aba "Pergunte à IA": o usuário escreve a pergunta em linguagem comum (ex.: "posição da SBDI-1 sobre PLR dos aposentados do Santander") e recebe um parecer como o do IAJUS: tese, precedentes com link para a íntegra, pontos pendentes (IRR/repetitivos) e ressalvas da pesquisa.

## Como funciona para o usuário
1. Digita a pergunta e, se quiser, limita órgão (SBDI-1, Turmas, Pleno), período e tipo de decisão.
2. O sistema mostra o andamento: "planejando busca", "consultando TST", "lendo acórdãos", "escrevendo resposta".
3. A resposta sai em seções:
   - Tese predominante (em tópicos)
   - Precedentes encontrados: número, relator, data, resultado e botão "Íntegra" (abre o painel já existente)
   - Precedentes citados dentro dos votos
   - Pendências: incidentes de recursos repetitivos / IRR relacionados
   - Divergências entre Turmas (quando houver)
   - Ressalvas: o que a busca não cobriu
4. Botões: copiar, gerar Word, vincular os precedentes a um processo, e "aprofundar" (pergunta seguinte na mesma conversa).
5. Histórico das consultas do usuário fica salvo e pode ser reaberto.

## Regras
- A IA só cita decisões que vieram de fato da busca no TST; cada citação leva ao inteiro teor. Nada inventado.
- Sempre exibe a ressalva de que a pesquisa é uma amostra, não levantamento exaustivo.
- Usa a API da OpenAI direta (regra do projeto), sem custo da Judit.
- Histórico visível só para quem fez a consulta.

## Detalhes técnicos
- Nova função de servidor `jurisprudencia-tst-ia` (verify_jwt = true, OPENAI_API_KEY):
  1. IA gera 2 a 4 buscas (termos + filtros de órgão/tipo) a partir da pergunta.
  2. Reusa `tst.ts` para pesquisar no backend do TST (descoberta via config.json) e junta/deduplica resultados.
  3. Busca inteiro teor dos ~8 mais relevantes, usando o cache de 30 dias `jurisprudencia_tst_cache`.
  4. IA redige o parecer em JSON estruturado (seções acima), citando só IDs recebidos; o servidor descarta citações sem correspondência.
  5. Resposta em streaming de etapas para a tela.
- Tabela `jurisprudencia_tst_consultas_ia` (usuário, pergunta, filtros, resposta JSON, precedentes, criado_em), RLS por auth.uid(), com GRANTs.
- Componentes novos em `src/components/jurisprudencia/` (aba IA, cartão de resposta, histórico); Word reaproveita o gerador existente.
- Teste da regra que remove citações não encontradas na busca.

## Limites
- Depende da busca não oficial do TST; se ela falhar, a tela avisa e não gera resposta.
- Cobre só o TST (não STF/TRTs) nesta primeira versão.
