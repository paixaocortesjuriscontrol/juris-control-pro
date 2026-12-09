# Títulos das colunas inteiros nas Pautas de Julgamento

Hoje os títulos longos (ex.: "SUSTENTAÇÃO ORAL", "DESISTÊNCIA DO RECURSO", "ENTREGA DE MEMORIAIS", "SOLICITAÇÃO ROSA OLIVEIRA") quebram em duas linhas e a segunda linha fica escondida atrás da linha das caixas de filtro.

## O que muda
- A linha de títulos cresce o necessário para mostrar o título inteiro, em quantas linhas precisar.
- A linha de filtro fica logo abaixo dos títulos, sem cobri-los, e continua fixa ao rolar.
- Nada muda na planilha baixada nem nos dados.

## Detalhes técnicos
- `src/components/pautas-tst/PlanilhaPautas.tsx`: a `<tr>` do cabeçalho passa de altura fixa (`alturaPx`) para altura mínima; um ref mede a altura real dela (ResizeObserver) e esse valor vira o `top` fixo da linha de filtro, no lugar de `alturaPx`.
- Versão 10.5.32 com nota no histórico.
