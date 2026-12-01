# Lentidão da Santander Cível: telas mais usadas

## O que já dá para afirmar

O sistema não guarda quais telas cada pessoa abre. Só registra logins. Por isso, hoje não é possível listar "as telas mais acessadas" da Santander Cível. O que existe é o registro das consultas mais pesadas no banco, e elas apontam para as telas que essa equipe usa o dia todo:

| Consulta pesada | Tela | Média | Pico |
|---|---|---|---|
| Busca de processo por número/parte dentro da coordenação | Cadastro de Tarefa/Prazo (escolher o processo) | 1,27 s | 1,8 s |
| Contadores do Monitoramento | Menu lateral (todas as telas) | 0,48 s | 4,6 s (já corrigido hoje) |
| Notificações | Sino (todas as telas) | 0,33 s | 5,6 s (já corrigido hoje) |
| Situação de tarefa, uma por vez (7.140 chamadas) | Workflows ao concluir etapas | 0,002 s cada, mas em massa | — |
| Permissões de menu | Ao abrir o sistema | 0,19 s | 2,3 s |
| Lista completa de clientes | Filtros e cadastros | 0,42 s | 2,1 s |
| Processos por advogado responsável (350 chamadas) | Ficha/listas de processos | 0,02 s | 1,9 s |

## O que fazer

1. **Passar a registrar as telas acessadas.** Cada troca de tela grava pessoa, coordenação, tela e horário. Assim, num próximo pico, dá para ver exatamente quem estava em qual tela. Só administradores leem esse registro, e os registros com mais de 90 dias são apagados.
2. **Busca de processo no cadastro de Tarefa/Prazo:** hoje o banco procura pelo nome em todos os processos e depois filtra pela coordenação. A ideia é fazer uma busca pronta que filtre primeiro pela coordenação, com limite de 20 resultados. Os resultados continuam os mesmos.
3. **Workflows:** juntar as consultas de situação das tarefas em uma só, em vez de uma por tarefa.
4. **Lista de clientes e processos por advogado:** guardar a lista de clientes por 10 minutos e buscar só nome e id. Também conferir o índice de coordenação + advogado responsável.
5. **Medir de novo** depois da publicação, para confirmar se a capacidade extra do banco ainda é necessária. Voltar ao tamanho anterior é decisão sua, só depois de alguns dias de uso normal.

## Detalhes técnicos

- Nova tabela `acessos_telas` (user_id, coordenacao_id, rota, acessado_em). A gravação usa a sessão do próprio usuário, sem enviar dados extras. O RLS deixa cada pessoa inserir só os próprios registros e só administradores lerem (`has_role`). Índice por (acessado_em desc). Limpeza por cron diário. A gravação fica no `MainLayout`, a cada mudança de `location.pathname`, com debounce para não gravar duas vezes.
- RPC `buscar_processos_coordenacao(_coord uuid, _termo text, _limite int)`, STABLE INVOKER: parte de `processos_coordenacoes_responsaveis` filtrada por coordenação e usa os índices trigram de `numero`/`polo_ativo`. Usada em `NovaTarefaDialog.tsx` (linha ~380) e nos outros seletores com o mesmo `pcr!inner`.
- `workflowExecutor.ts` (~1098–1113): trocar as leituras de `status` por id por um `in()` em lotes de 100.
- Índice `processos (coordenacao_id, advogado_responsavel_id)` se o EXPLAIN mostrar varredura.
- Sem mudança nas regras de quem vê o quê.
