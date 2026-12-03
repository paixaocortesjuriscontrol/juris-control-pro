# Audiências "invisíveis" no processo 0001959-37.2026.5.10.0019 (Dra. Janaina)

## O que foi encontrado
- Procede: o processo tem 4 audiências da coordenação da Dra. Janaina, todas pendentes, mas a aba Audiência aparece vazia (sem número).
- Uma audiência cadastrada em 18/11/2026 ficou com o ano digitado errado: **22027** (em vez de 2027), em 22/02, 08:00 BRT.
- Essa data impossível faz a lista de audiências da ficha falhar inteira, então nenhuma aparece — nem as corretas.
- Hoje (03/12/2026) foram cadastradas 3 audiências iguais para 22/02/2027 às 16:06 BRT (12:48, 12:49 e 12:50). O aviso dizia "já existem 2" porque elas existem, só não apareciam. A terceira foi criada ao clicar OK.

## O que será feito
1. Corrigir o ano da audiência de 18/11 de 22027 para 2027 (mantendo 22/02, 08:00 BRT), com backup antes.
2. Deixar a lista de audiências da ficha tolerante a datas inválidas: um item com data quebrada aparece marcado como "data inválida" em vez de sumir com todos.
3. Validação de datas em todos os tipos (Tarefa, Prazo, Evento, Audiência, Ata e Parcelamento), no cadastro e na edição: bloquear ano com mais de 4 dígitos ou fora de 2000–2100 e data de término antes do início, com mensagem clara indicando o campo.
4. As 3 audiências repetidas de 16:06 não serão apagadas: após a correção elas aparecem marcadas como repetidas para a Dra. Janaina cancelar as sobras.
5. Procurar outras audiências/atividades com ano de 5 dígitos em todas as coordenações e listar em planilha (sem alterar nada além desta).

## Detalhes técnicos
- Causa: `getAudienciaBusinessKey` em `src/pages/ProcessoDetalhes.tsx` chama `new Date(...).toISOString()`; com "22027-02-22" a data é inválida e lança RangeError, derrubando o `queryFn` de `audiencias-processo` (resultado vazio). A ordenação usa `getTime()` (NaN).
- Correção de dado: `update audiencias_detectadas set data_audiencia = data_audiencia - interval '20000 years'` só no id `0ad4c2dd-…`, com backup em tabela.
- Guardas: helper seguro de data (retorna null se inválida) usado na chave e na ordenação; função única `validarDataItem` em `src/lib` usada no `NovoItemPanel` e na edição inline das fichas, com teste da regra.
