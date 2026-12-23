# Defesas na exportação do relatório de atividades

## Pedido e conferência
A reclamação procede: o painel lateral de exportação oferece Tarefas, Atas, Eventos, Prazos, Audiências e Parcelamentos, mas não Defesas. A exportação filtra por esses tipos; a identificação existente de defesa usa a marcação `eh_defesa` em um prazo.

## Alteração proposta
1. Adicionar **Defesas** às opções de seleção do relatório, ao lado de Atas, mantendo o painel lateral direito.
2. Ao selecionar somente Defesas, exportar apenas os prazos marcados com **É uma defesa? Sim**, com seus processos, descrições e demais informações já presentes no relatório.
3. Preservar o comportamento de **Prazos**: inclui todos os prazos, inclusive defesas. Selecionar Prazos e Defesas juntos não duplica registros; Todos os tipos também não duplica.
4. Manter os filtros existentes de datas, situações, pessoas e coordenações, sem alterar cadastros, marcações ou permissões.

## Detalhes técnicos
- Acrescentar a opção em `ExportarAtividadesDialog`.
- Traduzir Defesas para o tipo base prazo na consulta da agenda; aplicar a marcação com `isPrazoDefesa` na seleção final, sem criar um novo tipo de atividade.
- Preservar os rótulos e agrupamentos atuais do Excel: defesa continua sendo prazo. O recorte Defesas determina quais registros entram.
- Nenhuma alteração no Supabase é necessária.

## Verificação
- Testar Defesas isoladas, Prazos isolados, Prazos + Defesas, Defesas + outro tipo e Todos os tipos.
- Conferir no navegador a seleção e o download do Excel com dados simulados, incluindo uma defesa e um prazo comum, verificando os registros do arquivo.
- Conferir compilação e atualizar a versão do menu. Informar separadamente qualquer validação com conta real que não seja possível realizar.
