# Opção Todas na Lista do Painel

## Objetivo
Adicionar **Todas** ao seletor **Mostrar por**, mantendo as opções Data limite, Data fatal, Data-base e Data do cadastro.

Ao escolher **Todas** e a data **03/12/2026**, a Lista mostrará as atividades em que pelo menos uma dessas quatro referências corresponde a esse dia. Não significa listar atividades de qualquer data.

## Comportamento
- Unir os resultados das quatro referências, inclusive atividades com vencimento em outro mês, mas cadastradas ou com data-base no dia escolhido.
- Mostrar cada atividade uma única vez, mesmo quando várias datas coincidirem. Manter o tratamento das séries recorrentes sem multiplicar o cadastro por causa das referências combinadas.
- Preservar o acesso por coordenação e os filtros existentes. **Cadastradas por mim** e **Sem processo** continuam funcionando junto com **Todas**.
- Manter **Data limite** como seleção inicial. O botão de ordenação continua apenas ordenando.
- Não alterar datas, situações, cadastros, outras visões do Painel ou o banco de dados.

## Implementação
1. Incluir **Todas** no seletor e na regra compartilhada que verifica o dia da atividade.
2. Adaptar a busca para reunir os dias da agenda encontrados pelas quatro referências e carregar os períodos necessários, eliminando duplicações e preservando o aviso quando o resultado for parcial.
3. Conferir a Lista e os filtros combinados; atualizar a versão exibida no menu e a documentação da mudança.

## Verificação
- Testar uma atividade para cada referência, todas no dia 03, incluindo vencimento fora do mês selecionado.
- Testar exclusão de atividades sem nenhuma data correspondente e ausência de duplicatas quando duas ou mais datas coincidirem.
- Testar a data do cadastro pelo horário de Brasília e manter os testes de recorrência e eventos de vários dias.
- Conferir a opção no aplicativo; se o acesso com login impedir a conferência, registrar essa limitação sem executar alterações em dados reais.

## Detalhes técnicos
O seletor em `PainelControle.tsx` usa os rótulos e o tipo `ReferenciaDiaLista` de `atividadesDaAgenda.ts`. A busca `buscarItensDoDiaPorReferencia` já localiza períodos fora do mês antes de ler a agenda. A implementação estenderá esses mesmos caminhos para combinar as quatro referências, sem criar uma busca paralela nem mudar permissões.
