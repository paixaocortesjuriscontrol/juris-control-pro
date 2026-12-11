# Liberar agendamentos do Cleiton Júnior

## O que foi conferido
- Cleiton Júnior tem o perfil advogado e participa de duas coordenações: Santander Trabalhista e Citibank, nas duas como advogado.
- Na Santander Trabalhista existe, desde 24/11/2026 às 08h59 (BRT), um bloqueio para o cargo advogado nos quatro tipos: prazo, tarefa, evento e audiência. A reclamação dele procede.
- Na Citibank não há bloqueio, então lá ele já consegue agendar.
- O bloqueio vale para todos os advogados da Santander Trabalhista, não só para ele.

## Proposta
1. Abrir uma liberação individual para o Cleiton na Santander Trabalhista, nos quatro tipos, e manter o bloqueio para os demais advogados, porque essa regra foi escolhida pela coordenação.
2. Antes de mudar, guardar uma cópia das regras atuais da coordenação.
3. Conferir a liberação simulando um agendamento com a conta dele, sem gravar atividade real.

## Alternativa
- Se a coordenação quiser liberar todos os advogados, basta ligar de novo "advogado" em "Quem pode agendar" da Santander Trabalhista. Isso não precisa de mudança no sistema.

## Detalhes técnicos
- Tabela `permissoes_agendamento_coordenacao`, coordenação `70d3e1ba-70ff-46d0-a6cf-4d4b553d324a`, linhas `cargo = advogado`, `permitido = false`.
- Inserir linhas com `user_id = 5890487a-e90e-4467-937e-1d9b378507bc`, `permitido = true`, se o trigger `trg_bloquear_config_agendamento` der prioridade às regras por pessoa. Isso precisa ser confirmado lendo a função antes. Se ele não der, o caminho é a liberação pelo cargo na tela.
