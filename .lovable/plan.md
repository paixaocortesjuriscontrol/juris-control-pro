# Parcelas na Lista: sem linha repetida e com o responsável

## O que foi conferido

Processo 0020922-22.2020.5.04.0003, cadastro "PARCELAMENTO CPC" feito pela Jéssica Alves em 29/12/2026 às 12h13 (BRT), Coordenação Dra. Beatriz Costa.

- Estão gravadas exatamente 3 parcelas, todas pendentes: 04/01/2027, 12/01/2027 e 04/02/2027. Nada foi agendado a mais.
- A quarta linha da Lista é o próprio cadastro principal (rótulo "Parcelamento recorrente", 04/01/2027), exibido junto com as parcelas. É repetição de tela, não um quarto agendamento.
- Felipe Leite está gravado como participante do cadastro principal. As parcelas não têm pessoas próprias, e a Lista hoje não busca as pessoas do cadastro principal para elas: por isso aparece "—".

A reclamação procede nos dois pontos.

## O que será feito

1. Linha repetida
   - A Lista, os cartões de contagem e a planilha passam a ocultar o cadastro principal sempre que as parcelas dele estiverem na mesma relação, qualquer que seja o caminho que montou a relação (mês, dia, busca por processo, vencidos anteriores, clique no ranking).
   - Primeiro passo da execução: reproduzir a tela da Jéssica com dados simulados (busca pelo processo na Lista) para confirmar por qual caminho o cadastro principal ainda entra; a versão 10.5.96 já o ocultava no calendário e no carregamento do mês.
   - Sem parcelas carregadas, o cadastro principal continua aparecendo, como hoje. Cadastros separados do mesmo processo não são ocultados.

2. Responsável nas parcelas
   - Cada parcela mostra os responsáveis e envolvidos do cadastro principal, na Lista, no painel do dia, no quadro, em Minhas Responsabilidades e na planilha.
   - A troca de responsável feita no cadastro principal aparece em todas as parcelas, sem cadastro repetido por parcela.

3. Conferência
   - Testes da regra: 3 parcelas + cadastro principal resultam em 3 linhas; parcela herda as pessoas do principal.
   - Teste no navegador com dados simulados: Lista com busca pelo processo, 3 linhas, Felipe Leite em cada uma, planilha com 3 linhas e a coluna de responsáveis preenchida.
   - Versão 10.5.97, com histórico e manual.

Nenhum dado será alterado: datas, parcelas e pessoas ficam como estão.

## Detalhes técnicos

- `src/lib/parcelasAgenda.ts`: `semPaisDeParcelas` já existe; aplicar também na relação final do Painel (`itensListaVisiveis`/base dos cartões e a busca histórica em `PainelControle.tsx`), que junta várias leituras depois que cada uma já foi filtrada isoladamente.
- `src/hooks/usePessoasItens.ts`: `fonteDoItem` devolve `null` para IDs `parcela-…`; passar a resolver a parcela como `eventos:<grupo_parcelas>` (chave e ID de busca), reaproveitando `buscarPessoasItens`.
- `src/lib/pessoasItensExportacao.ts`: incluir `participantes_evento` como responsáveis de eventos quando `evento_responsaveis` estiver vazio (é onde o parcelamento grava a pessoa), sem duplicar nomes.
- `src/hooks/useAgendaUnificada.ts`: a parcela herda `participantes` do cadastro principal, para os filtros por pessoa.
- Testes em `parcelasAgenda.test.ts` e novo teste de `fonteDoItem`/chave; regressão em `scripts/test_parcelas_painel.py`.

## Pontos de atenção

- Com filtro por pessoa, as parcelas passam a aparecer para o responsável do cadastro principal; hoje podem ficar de fora.
- A conferência com o login real da Jéssica só é possível depois de publicar.
