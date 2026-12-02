# Renomear "Cumprido" para "Concluído com sucesso" na tela de cores

## Resposta
Sim, são a mesma situação. "Cumprido" é o nome interno que o sistema usa para tarefas e prazos. Na hora de mudar a situação, a pessoa escolhe "Concluído com sucesso", e o sistema grava "cumprido". Em eventos e audiências, ele grava "concluído", mas a cor é a mesma.

A tela "Cores das situações" mostra o nome interno, e é isso que confunde.

## O que muda
- Na tela "Cores das situações" da coordenação, "Cumprido" passa a se chamar **"Concluído com sucesso"**.
- A cor escolhida continua valendo para tarefas, prazos, eventos e audiências concluídos com sucesso.
- "Concluído sem sucesso" continua como item separado, com cor própria, sem se misturar com "Concluído com sucesso".
- Nenhum dado é alterado.

## Detalhes técnicos
- `src/lib/coresSituacao.ts`: rótulo de `cumprido` em `SITUACOES_CONFIGURAVEIS` → "Concluído com sucesso" (o alias `concluido → cumprido` já existe).
- Conferir se o filtro e o selo de situação usam o mesmo rótulo e alinhar só o texto.
