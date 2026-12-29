# Parcelas no calendário do Painel

## Conferência da reclamação

A reclamação procede. No processo 0101305-30.2017.5.01.0082, da Coordenação Dra. Beatriz Costa, o parcelamento “05ª PARCELA” tem duas parcelas gravadas: 04/01/2027 e 29/01/2027, ambas pendentes. São as mesmas datas da imagem.

O calendário recebe as parcelas individuais, mas o filtro Parcelamentos aceita somente o cadastro principal. As parcelas individuais chegam identificadas como `prazo_parcela` e o filtro as classifica como Prazo, não como Parcelamento. Isso explica a imagem: o cadastro principal aparece em 04/01, enquanto a parcela de 29/01 é escondida.

Também existe um cadastro separado “06ª PARCELA”, com uma parcela em 29/01/2027. Não apagar nem unir esse cadastro: não há autorização para isso.

## Correção

1. Incluir as parcelas individuais no filtro Parcelamentos do Painel, mantendo a compatibilidade com o filtro Prazos que já as inclui.
2. Alinhar calendário, Lista, classificação usada nas contagens e exportação, para que escolher Parcelamentos inclua seus vencimentos individuais.
3. Verificar a sobreposição entre o cadastro principal e a primeira parcela. Quando houver parcelas gravadas, mostrar os vencimentos individuais sem duplicar o cadastro principal na mesma data; preservar cadastros sem parcelas.
4. Manter as datas, valores, situação, responsáveis e vínculos como estão. Não gerar parcelas novas nem alterar a recorrência.
5. Testar a abertura da ficha a partir de cada parcela, mantendo o acesso ao parcelamento correspondente.

## Validação

- Teste da classificação: uma parcela individual é aceita em Parcelamentos; tarefas e prazos comuns não são.
- Teste de apresentação: duas parcelas em 04/01 e 29/01 aparecem nas respectivas datas, sem repetir o cadastro principal; um parcelamento sem parcelas continua visível.
- Conferência no navegador com o filtro Parcelamentos e a busca pelo número do processo, no calendário e na Lista, com dados simulados quando a sessão da Jéssica não estiver disponível.
- Conferir exportação e navegação entre meses com parcelas cujo cadastro principal está em outro mês.
- Verificar compilação e registrar a versão e o manual.

## Detalhes técnicos

- `src/hooks/useAgendaUnificada.ts` já expande `parcelas_evento` pela data de vencimento, com IDs individuais `parcela-<id>` e `grupo_parcelas` apontando ao evento principal. Preservar essa representação e as consultas existentes.
- Em `src/pages/PainelControle.tsx`, `passaFiltrosPainel` e `classificarItem` classificam `prazo_parcela` apenas como prazo. Ajustar os consumidores compartilhados sem mudar permissões ou estrutura de dados.
- Inspecionar as demais listas e os caminhos de exportação que compartilham essa classificação antes de alterar, mantendo a compatibilidade dos filtros existentes.

## Resultado esperado

A Jéssica verá cada parcela na data gravada, sem precisar cadastrar outro parcelamento para fazer o vencimento aparecer. A correção não apaga nem muda os registros existentes.
