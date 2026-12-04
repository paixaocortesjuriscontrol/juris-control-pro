# Prazos em dias corridos antecipados para o dia útil anterior

## Regra
Todo prazo ou tarefa contado em **dias corridos** que cair em sábado, domingo ou feriado vai automaticamente para o **dia útil anterior**. Prazos em dias úteis continuam como estão (já pulam fim de semana; feriados conforme a opção da coordenação).

## Onde vale
- Cadastro de nova tarefa/prazo com "Em N dias corridos" (modelos de tarefa).
- Etapas de workflow com prazo em dias corridos (data prevista e data fatal).
- Recalculo da data quando a data-base muda (datas-base).
- Itens já salvos não são alterados.

## Feriados
Usa os mesmos feriados de cada coordenação (nacionais, se ligados, e os próprios). Sem feriados ligados, antecipa só sábados e domingos.

## Aviso na tela
Quando a data for antecipada, mostrar ao lado do campo: "Antecipado de dd/mm (sábado) para dd/mm".

## Detalhes técnicos
- Nova função `antecipararParaDiaUtil(data, coordenacaoId)` em `src/lib/feriados.ts`, usando `ehFeriado` e o cache já pré-carregado.
- Aplicar no ramo `corridos` de `src/lib/aplicarPadroesModelo.ts`, em `calcularDataOffset` (`dias_corridos`) de `src/lib/workflowExecutor.ts` e em `src/lib/datasBase.ts`.
- Testes em `src/lib/datasBase.test.ts`: corrido caindo no sábado → sexta; no domingo → sexta; em feriado da coordenação → dia útil anterior; dia útil fica igual.
- Sem mudança no banco.
