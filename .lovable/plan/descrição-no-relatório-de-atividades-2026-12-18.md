# Descrição no relatório de atividades

## Ajuste
- Na planilha gerada por **Painel de Controle → Exportar Atividade**, inserir a coluna **Descrição** imediatamente depois de **Título** e antes de **Data prevista**.
- Preencher com o texto que o advogado gravou no campo **Descrição** da tarefa, mantendo quebras de linha. Quando a atividade não tiver descrição, a célula ficará vazia.
- Aplicar o mesmo preenchimento às tarefas incluídas pela conferência automática da exportação, para que nenhuma linha perca a descrição.
- Manter filtros, ordenação, demais colunas, resumo e conferência como estão. Não haverá alteração no banco de dados.

## Verificação
- Atualizar o teste da ordem das colunas para exigir `Título`, `Descrição`, `Data prevista` nessa sequência e conferir o texto exportado.
- Testar uma tarefa com descrição, inclusive com quebra de linha, e outra sem descrição.
- Gerar e abrir uma planilha de conferência para verificar o cabeçalho, os valores e o deslocamento das colunas seguintes; executar os testes relacionados e a verificação do projeto.

## Detalhes técnicos
- `src/pages/PainelControle.tsx`: acrescentar `Descrição` logo após `Título` na montagem das linhas; a descrição já chega em `ItemAgendaUnificado`, portanto não é necessária uma nova consulta para o fluxo principal.
- `src/lib/conferenciaExportacao.ts`: incluir a descrição das tarefas lidas pela conferência e repassá-la às linhas adicionadas em `PainelControle.tsx`.
- `src/lib/linhasRelatorioAtividades.test.ts`: cobrir a nova ordem e o conteúdo; `src/lib/relatorioAtividadesExcel.ts` já utiliza a ordem das chaves e quebra de texto nas células.
- Registrar a novidade na versão e no manual do sistema, seguindo o padrão atual do projeto.
