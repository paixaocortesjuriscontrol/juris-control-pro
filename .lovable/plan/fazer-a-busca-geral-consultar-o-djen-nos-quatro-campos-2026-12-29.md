# Fazer a busca Geral consultar o DJEN nos quatro campos

## O que está acontecendo

A tela diz "Busca Geral (partes, advogados, conteúdo e processo)" e a regra do sistema é essa mesma. O que conferi agora no motor de busca:

- Na hora de **aceitar** uma publicação, a Geral olha os quatro campos (partes, advogados, conteúdo e processo). Essa parte está certa.
- Na hora de **pedir** as publicações ao DJEN, a Geral envia só uma consulta, pelo texto. O DJEN só devolve o que tem o termo no corpo da publicação. Publicação com o nome apenas no cadastro de advogado ou de parte nem chega para ser avaliada.

Ou seja: a busca Geral deveria ir em tudo, como você diz, mas hoje não vai. É uma falha do motor, não uma opção a escolher.

Minha conferência de 28/12 estava errada: as publicações que usei como prova tinham sido capturadas antes de 23/12, quando o termo ainda era busca por advogado. O teste de 29/12 mostrou o contrário:

- repetição de 18/12/2026 no TJPR, termo OSMAR MENDES PAIXÃO CORTES, em Geral: nenhuma das 16 publicações veio;
- as 28 publicações de 17/12 que a Teste já tinha (nome só no campo de advogado) não voltaram nem como repetidas.

## O que será feito

1. **Corrigir a consulta da Geral.** Para cada termo e tribunal, o motor passa a consultar o DJEN por texto, por advogado e por parte, e junta os resultados sem duplicar. A regra de aceitação não muda.
2. **Alinhar a busca feita pelo navegador**, se ela tiver a mesma limitação, para os dois motores se comportarem igual.
3. **Registrar no resultado de cada execução** quantas publicações vieram de cada consulta (texto, advogado, parte), para medir o ganho e o tempo extra.
4. **Publicar o motor no servidor de buscas** e confirmar que a versão nova está rodando.
5. **Prova com o caso real**, só na Coordenação Teste e só no termo OSMAR:
   - repetir 18/12/2026 e conferir os 16 IDs um a um;
   - repetir 17/12/2026 e conferir que as 28 já existentes voltam como repetidas.
6. **Corrigir a planilha da conferência** (nova versão) com a classificação certa das 16 e o resultado da prova.

## O que não muda

- Nenhum termo, tribunal ou configuração de coordenação é alterado.
- Buscas por Parte e por Advogado continuam estritas (parte só em partes, advogado só em advogados).
- Nenhuma publicação existente é apagada ou movida.

## Ponto de atenção

A Geral passa a fazer três consultas em vez de uma por termo e tribunal. Hoje só a Teste usa Geral em volume (14 termos); as outras coordenações têm poucos. As buscas já esbarram no limite de requisições do DJEN, então o passo 3 serve para acompanhar o impacto. Se o tempo subir demais, a alternativa é reduzir tribunais por termo, não voltar a consulta única.

## Detalhes técnicos

- `monitor-servidor/engines/paralela.js`: em `buildParams`, o ramo `tipo === "geral"` gera hoje apenas `params.texto` (inclusive para `termos_or`). Passará a gerar três variantes por termo: `texto`, `nomeAdvogado` e `nomeParte` (esta com `termoParteParaBusca`), reaproveitando `baseParams` e a paginação existente.
- Deduplicação pelo ID da publicação antes de gravar; checkpoint por variante para a retomada não pular consultas.
- `validarPublicacao` (ramo `geral`) fica como está.
- Conferir `supabase/functions/monitorar-djen` e aplicar a mesma regra se a consulta for só por texto.
- Contadores por variante no resultado da execução (`novas_por_consulta`).
- Teste automatizado: termo Geral gera as três consultas; termos Parte e Advogado continuam com uma.
- Execuções de prova enfileiradas em `execucoes_servidor` com `monitoramentoIds` do termo OSMAR e `coordenacaoId` da Teste, como as anteriores.
