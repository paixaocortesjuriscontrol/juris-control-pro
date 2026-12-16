# Escolha do tribunal na busca superior da Judit

## Situação confirmada

- O botão **Tribunais superiores** da ficha do processo envia atualmente apenas `tribunais_superiores: true`; a consulta procura STJ, STF e TST em conjunto.
- A confirmação de custo já ocorre antes da consulta, e o resultado aparece na aba **Análise Judit**.
- A [documentação oficial da Judit](https://docs.judit.io/requests/requests) prevê o acréscimo de 30% quando a busca superior é acionada e aceita filtro por tribunal com `search_params.filter.tribunals.keys`.
- Escolher um tribunal organiza a consulta e o histórico do Juris Control, mas não altera a indexação feita pela Judit nem reduz o adicional de 30%.
- O escritório confirmou o plano de **R$ 3.000/mês** e escolheu aplicar a [tabela pública correspondente](https://judit.io/planos-api/) no Consumo Judit: consulta processual a **R$ 0,21** (14.285 transações) e autos processuais com anexos a **R$ 2,63** (1.140 transações). As 4.000 consultas a R$ 0,25 pertencem à faixa de R$ 1.000/mês.
- O adicional de 30% incide sobre o valor de uma consulta, não sobre o plano inteiro. Com a tabela escolhida, a busca superior equivale a **R$ 0,273** na consulta processual e **R$ 3,419** com anexos.

## Comportamento da tela

1. Ao clicar em **Tribunais superiores**, abrir a confirmação com as opções **Todos**, **STJ**, **STF** e **TST**; **Todos** será a opção inicial.
2. A confirmação mostrará claramente o tribunal escolhido e explicará que a consulta é nova, tem adicional de 30% sobre o valor padrão de uma consulta e não altera o formulário automaticamente.
3. Nenhuma chamada será feita ao trocar a opção ou cancelar; a consulta só será enviada à Judit depois do comando de confirmação.
4. Com um tribunal específico, a resposta, a escolha da instância para a capa, os números relacionados e os avisos respeitarão esse tribunal. O processo de origem continuará disponível na lista de instâncias quando a Judit o devolver.
5. A consulta e o histórico da Análise Judit registrarão a sigla escolhida, para distinguir posteriormente uma busca só no STJ de uma busca em todos.
6. O botão Judit comum e o Acompanhamento Especial não mudam neste ajuste; o acompanhamento automático continua seguindo a opção já existente, sem seleção individual de tribunal.
7. O **Consumo Judit** passará a calcular o histórico exibido com a tabela de R$ 3.000 escolhida pelo escritório: R$ 0,21 para consulta comum, R$ 2,63 para consulta com anexos e 30% adicionais quando houver busca superior.

## Detalhes técnicos

- `ProcessoVisaoGeralForm.tsx`: acrescentar a seleção de tribunal à janela de confirmação e enviá-la à função; atualizar os avisos e o registro da consulta.
- `supabase/functions/_shared/judit-instancias.ts`: manter `should_search_superior_instances: true` e, quando houver escolha específica, acrescentar `filter.tribunals = { keys: [sigla], not_equal: false }`; fazer a seleção da instância e dos relacionados respeitar a mesma sigla.
- `busca-judit-processos-e-casos`: validar os valores permitidos (`TODOS`, `STJ`, `STF`, `TST`), rejeitar valores desconhecidos e devolver a escolha em `_judit_meta`.
- Preservar a compatibilidade das chamadas atuais: ausência da sigla continua significando busca em todos os tribunais superiores.
- `juditCusto.ts` e `ConsumoJudit.tsx`: centralizar a tabela escolhida, substituir R$ 0,25 por R$ 0,21 e R$ 3,75 por R$ 2,63, mantendo o acréscimo de 30% em uma única função de cálculo.
- Não criar tabela nem coluna: a escolha ficará nos registros de consulta já existentes e nos metadados da resposta.
- Atualizar os testes de `judit-instancias`, os manuais, a regra técnica da função e a versão para **10.5.59**.

## Verificação

- Testar o corpo da requisição para **Todos**, **STJ**, **STF** e **TST**, incluindo a prioridade da instância e a filtragem dos números relacionados.
- Testar a tela com resposta simulada: cancelar não chama a função; escolher STJ envia somente STJ; a confirmação mostra o adicional; o histórico identifica a escolha.
- Conferir que o botão Judit comum e o Acompanhamento Especial permanecem inalterados.
- Não fazer consulta real que consuma a franquia durante os testes. Uma verificação real na Judit só será feita se houver autorização expressa.
- Testar os novos valores: R$ 0,21 na consulta comum, R$ 0,273 na superior, R$ 2,63 com anexos e R$ 3,419 com anexos e busca superior; conferir os totais do histórico e do ciclo mensal.
- A equipe verá a alteração na ficha do processo somente depois da publicação da versão **10.5.59**.
