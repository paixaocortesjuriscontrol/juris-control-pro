# Jurisprudência: TST separado dos demais tribunais

## Situação confirmada

- A tela `/jurisprudencia-tst` já oferece pesquisa com filtros e paginação, ementa e dispositivo, inteiro teor sob demanda, seleção de decisões, Word, planilha, vínculo a processos e a aba Pergunte à IA com histórico próprio.
- A função `jurisprudencia-tst` consulta a fonte do TST e guarda a íntegra em cache por 30 dias. Suas chamadas de IA ainda usam OpenAI direta com `gpt-4o-mini` e serão migradas neste trabalho.
- O projeto já possui o adaptador compartilhado `geminiChatCompletionsFetch`, compatível com respostas estruturadas em JSON, e as chaves `GEMINI_API_KEY`, `GEMINI_API_KEY_DJEN` e `GOOGLE_API_KEY` estão configuradas; seus valores não foram lidos.
- A IA do TST só aceita citações cujos identificadores vieram da pesquisa real; links e números não encontrados no material são removidos ou sinalizados.
- Os vínculos atuais ficam em `processo_jurisprudencias`, com acesso ao processo verificado por `can_access_processo`; o histórico de IA é visível apenas ao seu autor.

## Organização escolhida

1. Manter **Jurisprudência TST** como tela, rota, função e estrutura de dados independentes, sem mudar seus recursos, vínculos ou histórico; somente o provedor de IA será substituído.
2. Criar **Jurisprudência — Demais Tribunais**, em `/jurisprudencia-tribunais`, com item próprio no menu e acesso por usuário conectado.
3. Na nova tela, a pessoa escolhe o tribunal antes de pesquisar. A pesquisa será feita em um tribunal por vez, para não misturar filtros, totais e paginação incompatíveis entre fontes.
4. Cada decisão mostrará com destaque o tribunal e a fonte oficial. Nenhum tribunal aparecerá como disponível antes de sua integração estar funcionando.

## Recursos da nova tela

- Abas **Pesquisa** e **Pergunte à IA**, como no TST.
- Pesquisa por termos, expressão exata, palavras alternativas e exclusão de palavras; número do processo, relator, órgão julgador, tipo de decisão, datas e ordenação quando a fonte escolhida oferecer esses campos.
- Exibir somente os filtros realmente suportados pelo tribunal selecionado, sem aparentar que um filtro foi aplicado quando a fonte o ignora.
- Resultados paginados, com número do processo, tipo, órgão, relator, datas de julgamento e publicação, ementa e dispositivo quando fornecidos.
- Íntegra aberta em painel lateral direito, carregada somente quando solicitada, com conteúdo limpo e link para o documento oficial.
- Seleção de decisões e exportação de Word com ementas, Word com inteiro teor e planilha, incluindo tribunal, fonte e link oficial.
- Vínculo da decisão a um processo pesquisado pelo número ou pelas partes, com observação opcional e atualização imediata da ficha do processo.
- Na ficha do processo, apresentar seções separadas para **TST** e **Demais tribunais**, com botões para abrir a pesquisa correspondente e possibilidade de remover cada vínculo conforme as permissões atuais.

## Cobertura e ordem de implantação

### Etapa 1 — STF e STJ

Integrar primeiro as pesquisas oficiais do [STF](https://jurisprudencia.stf.jus.br/) e do [STJ](https://processo.stj.jus.br/SCON/), incluindo os tipos de documentos, campos e íntegras que cada fonte disponibilizar.

### Etapa 2 — Justiça Federal e Justiça do Trabalho

- Verificar e integrar a pesquisa unificada da Justiça Federal e, quando necessário, as fontes próprias dos TRFs.
- Verificar e integrar o portal da Justiça do Trabalho e as fontes próprias dos TRTs, mantendo o TST exclusivamente na tela atual.
- Uma fonte regional só será adicionada se oferecer identificação estável da decisão e acesso à íntegra; não se usará o DEJT como substituto de uma base de jurisprudência.

### Etapa 3 — Demais tribunais

Avaliar TSE e TREs, STM, TJs, TJMs e demais tribunais com pesquisa pública oficial. Cada integração seguirá o mesmo contrato e só será liberada depois dos testes de pesquisa e íntegra. Fontes com captcha, exigência de login, proibição de automação ou ausência de acesso reutilizável ficarão fora do seletor e serão registradas como não integráveis, sem contornar essas restrições.

## Pergunte à IA

- Reutilizar o fluxo do TST: planejar de duas a quatro buscas, pesquisar por relevância e data, eliminar duplicidades, ler as decisões mais relevantes e responder com precedentes reais.
- Aplicar o prompt do escritório com as mesmas regras, adaptando apenas tribunal, filtros e origem do material.
- Limitar a consulta ao tribunal escolhido e registrar tribunal, filtros e fontes no histórico privado do usuário.
- Usar exclusivamente a **API Gemini do escritório**, por meio de `geminiChatCompletionsFetch` e das chaves já configuradas, com modelo `GEMINI_MODEL` ou `gemini-flash-latest`; não usar OpenAI, `gpt-4o-mini` nem Lovable AI Gateway.
- Migrar também as chamadas de planejamento estruturado e de resposta em Markdown da **Jurisprudência TST** para esse mesmo adaptador, preservando o prompt do escritório, o esquema JSON, o histórico e a proteção das citações.
- Aceitar somente citações cujo identificador tenha vindo da pesquisa da fonte oficial. Links externos inventados e números de processo ausentes do material serão removidos ou marcados como não conferidos.
- Permitir abrir a íntegra e vincular ao processo a partir dos precedentes citados, além de copiar a resposta, gerar Word e aprofundar a mesma conversa.
- Informar quando uma busca ou íntegra falhar; a IA não poderá apresentar como lida uma decisão que não foi recuperada.

## Persistência e segurança

- Criar estruturas próprias para os demais tribunais, sem alterar nem migrar os dados do TST:
  - cache de íntegras por tribunal e identificador externo, com validade de 30 dias;
  - histórico de consultas de IA por usuário;
  - vínculos entre decisões e processos, incluindo tribunal, identificador externo, dados de apresentação, link oficial e observação.
- Aplicar permissões de acesso equivalentes às atuais: usuários conectados leem o cache; somente o servidor grava nele; o histórico de IA pertence ao autor; vínculos exigem acesso ao processo por `can_access_processo`.
- Criar a função `jurisprudencia-tribunais` com JWT obrigatório, validação de todas as entradas por Zod, tempo limite nas chamadas e respostas de erro sem expor detalhes internos.
- Cada tribunal terá um adaptador isolado para pesquisa, listas e íntegra. O formato comum da decisão será único para a tela, as exportações e a IA.
- Não haverá captura automática contínua nem rotina agendada: as consultas acontecem quando o usuário pesquisa, com cache e limite de chamadas paralelas para reduzir carga nas fontes.

## Verificação

- Testes dos adaptadores com respostas reais registradas e limpas: pesquisa por termo e por número, filtros, paginação, datas, ausência de resultados, duplicidades, íntegra e falha da fonte.
- Testes da regra de citações da IA: precedente real aceito; identificador, link ou número inventado rejeitado.
- Teste de permissões: uma pessoa sem acesso ao processo não pode ler, criar ou remover seus vínculos; o histórico de IA não aparece para outro usuário.
- Teste na tela conectada para STF e STJ e, depois, para cada novo tribunal: pesquisar, mudar de página, abrir a íntegra, baixar Word e planilha, vincular a um processo e conferir o vínculo na ficha.
- Repetir a verificação da IA com uma pergunta real e confirmar que todas as citações abrem decisões da pesquisa.
- Testar a Jurisprudência TST depois da migração para Gemini: planejamento em JSON, resposta em Markdown, histórico, aprofundamento, íntegra e rejeição de citações inventadas.
- Registrar versão e notas a cada etapa. A equipe recebe cada alteração somente depois da publicação.

## Detalhes técnicos

- Novos arquivos em `src/pages`, `src/components/jurisprudencia` e `src/lib` para a página, o formato comum de decisão, os adaptadores de apresentação e as exportações.
- `src/App.tsx` e `src/config/menuItems.ts`: rota protegida e item **Jurisprudência — Demais Tribunais**, preservando o item do TST.
- `ProcessoJurisprudenciasCard.tsx`: leitura das duas origens e invalidação das duas listas após vincular ou remover.
- `supabase/functions/jurisprudencia-tst`: substituir somente as chamadas `openai` e `openaiTexto` pelo adaptador Gemini compartilhado, mantendo pesquisa, cache, prompt, formato da resposta e filtros de citação.
- `supabase/functions/jurisprudencia-tribunais`: entrada única, adaptadores por tribunal e o mesmo adaptador Gemini compartilhado para a IA.
- Migração nova com tabelas, concessões e políticas de acesso próprias para os demais tribunais; nenhuma alteração nas tabelas `jurisprudencia_tst_cache`, `jurisprudencia_tst_consultas_ia` ou `processo_jurisprudencias`.
- Manuais e regras de arquitetura serão atualizados para indicar que o TST e os demais tribunais usam telas e integrações separadas, mas o mesmo padrão de recursos e segurança.
