# Parar de pular o recesso automaticamente na contagem de prazos

## O que foi confirmado
- A reclamação procede. No print (Santander Cível, data base 01/12/2026, 14 dias úteis), a data limite deu 21/12/2026 e o prazo fatal deu 21/01/2027.
- A data limite é calculada sem recesso (pula só fins de semana e feriados da coordenação).
- O prazo fatal vem do prazo pré-programado do modelo de tarefa, cujo cálculo pula automaticamente 20/12 a 20/01 (regra do art. 775-A da CLT), para todas as coordenações, inclusive as cíveis.
- O mesmo pulo automático existe no cálculo das datas das etapas de workflow.

## O que muda
1. Retirar o pulo automático de 20/12 a 20/01 do cálculo do prazo do modelo (dias úteis e contagem inversa) e das datas das etapas de workflow. Esses cálculos passam a pular só sábado, domingo e os feriados que a coordenação cadastrou, igual à data limite.
2. A equipe que quiser considerar o recesso pode cadastrá-lo como feriado da coordenação (tela de Feriados da coordenação, já existente), e o sistema passa a pular esses dias em todas as datas, de forma igual.
3. Itens já salvos não são alterados; as datas continuam editáveis. Só os novos cálculos mudam.

## Conferência
- Teste automático: 01/12/2026 + 14 dias úteis sem feriados cadastrados dá a mesma data na limite e na fatal; com o recesso cadastrado como feriado, ambas pulam o período.
- Atualizar a versão do menu.

## Detalhes técnicos
- `src/lib/aplicarPadroesModelo.ts`: remover `emSuspensaoClt` de `addDiasUteis` e `subDiasUteis` (manter `ehFeriado`).
- `src/lib/camposEtapaWorkflow.ts`: remover `emSuspensaoClt` de `addDiasUteis`; passar a usar os feriados da coordenação se já disponível no chamador (`somarDiasUteis` de `src/lib/feriados.ts`).
- Testes em `node:test` ao lado dos existentes; registrar a regra em AGENTS.md e na memória (recesso só via feriados da coordenação).
