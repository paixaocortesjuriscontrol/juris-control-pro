# Nova linha visível e correção do HORÁRIO nas planilhas de pautas

## O que muda para a equipe
- Botão **Nova linha** sempre à vista, ao lado de "Baixar planilha", nas três planilhas (Pautas de Julgamento TST, Dra. Tatiana e Dra. Priscila). Ele abre o mesmo formulário de "Nova pauta" que já existe, já com a aba atual (Agenda, Audiências ou Dispensas) e a semana/mês selecionados.
- A coluna **HORÁRIO** passa a mostrar a hora no formato `HH:MM` (ex.: 14:00), e não mais "Sat Dec 30 1899 06:13:32…".
- As linhas que já estão gravadas com esse texto estranho são exibidas e baixadas corretamente, sem precisar digitar de novo.

## Passos
1. Conferir no banco quantas pautas têm HORÁRIO gravado no formato errado e de quais planilhas (só leitura), para confirmar a causa.
2. Criar uma função única que transforma o valor do Excel (número de fração de dia, data 1899, texto "Sat Dec 30 1899 …") em `HH:MM`.
3. Usar essa função na leitura das planilhas enviadas (Tatiana, Priscila e geral), na exibição da grade e no arquivo baixado.
4. Adicionar o botão "Nova linha" na barra da grade.
5. Teste automático para a conversão do horário (número 0,5833 → 14:00; texto 1899 → hora correta; "14:00" continua igual).
6. Verificar na tela e publicar.

## Detalhes técnicos
- Helper `normalizarHorario` em `src/lib/planilhaPautas.ts`, usado por `lerPlanilhaTatiana`, `lerPlanilhaPriscila`, `lerPlanilhaGeral`, pela célula `horario` em `PlanilhaPautas` e por `exportarPlanilhaPautas`.
- Texto "…1899 HH:MM:SS GMT-0306" vem de `Date` com fuso histórico LMT (-03:06); converter pelo horário UTC/serial para não perder 6 minutos.
- Corrigir registros já gravados só se o usuário pedir; por padrão a correção é na exibição e em novas cargas.
- Botão chama o mesmo `setNovo(...)` de `PautasTst.tsx` passando `aba_planilha` e `planilha_equipe` da rota.
