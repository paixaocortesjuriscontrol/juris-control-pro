# Lentidão e duplicação nos agendamentos (Santander Cível) — 01/12/2026

## O que foi confirmado
- **Procede a lentidão.** As buscas mais pesadas do banco hoje: pesquisa de processos por número/parte (média 1,7 s, picos 6,5 s), pesquisa de processo nas publicações DJEN (média 2,4 s, picos 7,7 s), lista de etiquetas (só 630 linhas, mas 0,4 s em média e 658 chamadas), permissões de menu (0,5 s, picos 7,9 s), clientes (até 7,4 s). Havia 42 consultas ativas ao mesmo tempo e 9 conexões presas "em transação" — o banco está congestionado, então tudo fica lento, inclusive carregar os responsáveis.
- **Procede a duplicação.** Nas últimas 10 horas, 4 grupos de tarefas repetidas, criadas com segundos de diferença (ex.: MANIFESTAÇÃO 0025978-74.2026.5.24.0001 três vezes entre 12:41:27 e 12:41:55; HABILITAÇÃO 4002635-88.2026.8.26.0125 duas vezes no mesmo segundo). É o clique repetido em Salvar enquanto a tela demora.

## O que será feito
1. **Fim da duplicação:** botão Salvar do painel de nova Tarefa/Prazo/Evento/Audiência fica travado ("Salvando…") do primeiro clique até a resposta; segundo clique é ignorado. Também na tela de agendamento da Análise DJEN.
2. **Responsáveis mais rápidos:** a lista de pessoas passa a ser carregada uma vez e reaproveitada entre aberturas do painel, em vez de buscar a cada vez.
3. **Pesquisa mais leve:** a pesquisa espera a pessoa parar de digitar (~400 ms) e só busca a partir de 3 caracteres, cancelando buscas antigas; processos passam a usar a busca global já existente.
4. **Etiquetas e permissões de menu:** guardar o resultado durante a sessão (mudam pouco) e ajustar as regras de acesso dessas duas tabelas para verificar a coordenação uma única vez por consulta, não linha a linha — mesmo resultado, menos custo.
5. **Duplicadas de hoje:** apenas listar as 4 para a equipe conferir; nada será apagado.

## Detalhes técnicos
- Guard `isSubmitting` + `useRef` em `NovoItemPanel` e no fluxo de agendamento de `AnaliseDjen.tsx`.
- `useQuery` com `staleTime` longo para profiles/etiquetas/`permissoes_menu_coordenacao`.
- Policies: `is_membro_coordenacao(coordenacao_id)` → `(select ...)` / subselect de coordenações do usuário; comparar EXPLAIN antes/depois.
- Investigar origem das conexões "idle in transaction" (`pg_stat_activity`) e, se forem jobs, ajustar timeout.
- Validar com EXPLAIN e nova leitura de `pg_stat_statements`.
