# Jurisprudência: STJ por dados abertos e demais tribunais pela VPS

## Situação confirmada

- **Jurisprudência — Demais Tribunais** já oferece STF, TRF4 e TRF2, com pesquisa, íntegra, IA, Word, planilha e vínculo a processos. O STJ ainda não aparece no seletor.
- O TST permanece em sua tela e estrutura próprias. Os históricos de IA e os vínculos dos demais tribunais já são separados por tribunal e podem receber STJ sem alterar os dados do TST.
- O [portal oficial de dados abertos do STJ](https://dadosabertos.web.stj.jus.br/dataset/integras-de-decisoes-terminativas-e-acordaos-do-diario-da-justica) informa que disponibiliza diariamente os metadados em JSON e as íntegras em ZIP das decisões terminativas e acórdãos publicados no dia anterior. O conjunto não inclui processos em segredo de justiça.
- O dicionário oficial identifica cada documento por `SeqDocumento` e informa publicação, tipo, registro, processo, relator, recurso, desfecho e assuntos. A amostra diária examinada tinha 3.344 registros, e o catálogo apresentou recursos repetidos para uma mesma data; a importação precisa ser em lotes e à prova de duplicidade.
- O teste dos endereços dos demais tribunais a partir da VPS ainda não foi enviado. Nenhum deles será liberado com base apenas em hipótese de funcionamento.

## Escopo decidido

1. Integrar o **STJ pelo acervo oficial de dados abertos**, sem usar nem contornar a verificação de navegador do SCON.
2. Fazer a carga inicial das publicações de **16/12/2025 até a data mais recente disponível**, correspondente aos últimos 12 meses escolhidos.
3. Atualizar o acervo uma vez por dia e **continuar acumulando o histórico**. Não apagar documentos quando ultrapassarem 12 meses.
4. Manter TST e demais tribunais em telas separadas, sem misturar caches, históricos ou vínculos.
5. Avaliar TSE, JT, CJF, TRF3, TRF1, TRF5, TRF6 e STM pela VPS em etapa própria. Captcha, login ou nova recusa de acesso continuam sendo limites: nenhum contorno.

## Etapa 1 — Acervo pesquisável do STJ

### Importação oficial

- Ler o catálogo oficial, localizar os arquivos diários de metadados e íntegras e processar uma data por lote.
- Usar `SeqDocumento` como identificador estável; relacionar cada metadado ao arquivo TXT de mesmo identificador dentro do ZIP.
- Deduplicar recursos repetidos do catálogo por data e conteúdo e deduplicar decisões por identificador. Uma nova execução do mesmo lote deve atualizar ou ignorar o que já existe, nunca criar cópias.
- Converter as datas oficiais corretamente, preservar os textos sem scripts ou marcação ativa e guardar o endereço oficial da fonte. O endereço direto da decisão só será usado se for confirmado em um documento real.
- Executar a carga inicial de forma retomável, com registro de datas concluídas, pendentes e com erro. Falha em um dia não pode apagar nem invalidar os dias já importados.
- Agendar uma execução diária para os arquivos novos e revisar os últimos dias em busca de atrasos ou lacunas. A rotina será específica dos dados abertos oficiais, sem varredura de páginas do SCON.

### Estrutura e pesquisa

- Criar uma estrutura própria para o acervo local do STJ, pois a pesquisa por texto e a importação diária não cabem no cache temporário de 30 dias usado pelas consultas ao vivo.
- Indexar texto, número do processo e registro, relator, tipo e datas. A pesquisa aceitará todas as palavras, expressão exata, palavras alternativas, exclusões, processo, relator, tipo e período, com paginação e ordenação por relevância ou data.
- Mapear `ACÓRDÃO` e `DECISÃO` para as bases já apresentadas na tela. Órgão julgador e demais campos só serão exibidos quando existirem na fonte oficial.
- Informar na tela que o STJ usa **Dados Abertos do STJ**, com atualização diária e cobertura iniciada em 16/12/2025, em vez de apresentá-lo como pesquisa ao vivo no SCON.

### Recursos existentes

- Acrescentar STJ ao seletor de **Jurisprudência — Demais Tribunais** somente depois de uma pesquisa e uma íntegra reais passarem.
- Reutilizar cartão de decisão, painel lateral de íntegra, seleção, Word, planilha e vínculo ao processo.
- Reutilizar o histórico privado de IA e os vínculos atuais dos demais tribunais com `tribunal = STJ`, preservando o isolamento por usuário e as permissões do processo.
- Na IA, pesquisar o acervo local e citar somente `SeqDocumento` recuperado com íntegra efetivamente lida. Falhas e limitações do período devem aparecer na resposta; nenhuma decisão externa ao acervo poderá ser apresentada como lida.

## Etapa 2 — Tribunais dependentes da VPS

- Primeiro, analisar a saída do teste já solicitado na Hostinger e confirmar o país de saída. Se necessário, repetir na VPS do Google.
- Para cada endereço que responder, testar uma pesquisa pública real e a abertura de uma íntegra, sem captcha nem login.
- Criar um caminho separado para jurisprudência na VPS, autenticado e limitado aos endereços oficiais permitidos, sem alterar as buscas, os horários ou as configurações do DJEN.
- Implementar um adaptador por tribunal, aproveitando o adaptador eproc somente quando o tribunal realmente usar esse sistema. TRF6 e STM devem ser testados novamente também pelo acesso direto antes de exigir a VPS.
- Liberar cada tribunal separadamente no seletor apenas após pesquisa, paginação e íntegra passarem. Um tribunal aprovado não depende da aprovação dos outros.
- Manter os tribunais que continuarem bloqueados fora da tela e registrar o motivo objetivo, sem prometer cobertura inexistente.

## Segurança e dados

- O acervo STJ será público para usuários conectados e gravável somente pelo servidor. O controle de importação ficará restrito ao servidor.
- A função de importação terá chamada autenticada, entradas validadas, tempo limite, lotes limitados e operação idempotente; não receberá SQL nem endereços arbitrários.
- Nenhuma alteração nas tabelas, caches, históricos ou vínculos do TST. Nenhuma mudança nos dados de coordenações ou nos monitoramentos DJEN.
- Os novos tribunais ao vivo continuarão usando o cache, o histórico de IA e os vínculos já existentes dos demais tribunais, sem migração adicional desnecessária.

## Verificação

- Testar o leitor do STJ com amostras oficiais: acórdão, decisão, campos vazios, datas, texto ausente, recursos repetidos no catálogo e documento repetido.
- Testar retomada da carga, preenchimento de lacunas e uma segunda execução do mesmo dia, conferindo que a quantidade não dobra.
- Conferir a cobertura inicial desde 16/12/2025 e uma atualização diária real, com total importado, falhas e data da última carga.
- Testar pesquisa por termo, expressão exata, exclusão, processo, relator, tipo, datas, relevância e paginação; abrir a íntegra e os arquivos exportados.
- Testar IA com precedente real e referência inventada, histórico isolado entre contas e vínculo permitido ou negado conforme o acesso ao processo.
- Para cada tribunal via VPS, guardar evidência de pesquisa e íntegra reais antes da liberação e testar falha da fonte sem exibir resultados de outro tribunal.
- Repetir os testes existentes de STF, TRF4, TRF2 e TST para evitar regressões. Atualizar regras técnicas e manuais; a equipe recebe a tela somente após a publicação.

## Detalhes técnicos

- Nova função `jurisprudencia-stj-importar` para catálogo, download, extração, lotes e rotina diária, separada das consultas dos usuários.
- Novas tabelas `jurisprudencia_stj_documentos` e `jurisprudencia_stj_importacoes`, com concessões e políticas de acesso, índices de busca e controle de duplicidade por `SeqDocumento` e lote.
- Novo adaptador `stj.ts` em `jurisprudencia-tribunais` para transformar o acervo local no contrato comum de `DecisaoTribunal`; inclusão de `STJ` nos tipos e no despacho da função.
- Ajustes em `JurisprudenciaTribunais.tsx` apenas para apresentar a origem e a cobertura do STJ; os componentes compartilhados permanecem os mesmos.
- A etapa da VPS reutiliza o padrão já existente de chamada autenticada com `x-proxy-token`, em rota própria e com lista fixa de hosts oficiais. Nenhum token será exposto no navegador ou nos registros.
- A documentação da função deixará explícita a diferença entre consulta ao vivo com cache e importação diária do conjunto oficial do STJ.
