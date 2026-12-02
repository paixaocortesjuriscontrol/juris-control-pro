# Painel de Controle mais rápido: tirar a sincronização de workflows do Painel

## O que foi encontrado
- A consulta mais repetida do banco é a leitura da situação de uma tarefa por vez (83.095 chamadas).
- Origem: toda vez que o Painel termina de carregar, ele verifica as 485 etapas de workflow em andamento, uma consulta por etapa, em fila. Isso acontece em qualquer modo (Agenda, Lista, Kanban etc.) e para cada usuário.
- Essa verificação não é necessária ali: quando alguém conclui um item, o sistema já avança o workflow na hora do salvamento. A verificação no Painel só serve de "rede de segurança".

## O que muda
1. O Painel deixa de sincronizar workflows. Abrir ou trocar de modo passa a só listar.
2. O avanço imediato ao concluir tarefa, prazo, audiência ou evento continua igual.
3. A rede de segurança vai para a tela de Workflows, feita em lote (no máximo 3 consultas em vez de 485), sem retomar fluxos travados automaticamente.
4. Indicadores para listar rápido: cada item passa a guardar marcas próprias (veio de workflow, processo em Acompanhamento Especial, tem publicação). O Painel lê essas marcas junto com a atividade, sem buscas extras depois da lista.
5. Após publicar, conferir no banco que a leitura item a item sumiu das mais frequentes e medir a abertura do Painel.

## Detalhes técnicos
- `useWorkflows.ts`/`PainelControle.tsx`: remover a chamada a `sincronizarWorkflowsPorItens` do Painel; na tela de Workflows, versão em lote com `.in("id", lote)` em blocos de 200 por tipo.
- Migração: colunas booleanas `de_workflow`, `acompanhamento_especial`, `tem_publicacao` em `tarefas`, `audiencias_detectadas` e `eventos_agenda`, mantidas por gatilhos (criação do item, mudança em `processos.acompanhamento_especial`, vínculo de publicação) e preenchidas uma vez para os itens existentes; `get_agenda_pessoal`/`get_agenda_escritorio` passam a devolvê-las.
- Os ícones da Lista/Agenda leem as colunas; as buscas de ícones em lote saem do Painel.
- Registrar no AGENTS.md: Painel nunca sincroniza workflows; indicadores vêm de colunas mantidas por gatilho.
