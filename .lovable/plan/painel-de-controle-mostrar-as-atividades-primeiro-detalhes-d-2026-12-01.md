# Painel de Controle: mostrar as atividades primeiro, detalhes depois

## Ordem atual (confirmada no código)
```text
Abrir o Painel
 ├─ 1. Papel do usuário, coordenações, membros (várias consultas em paralelo)
 ├─ 2. Ao mesmo tempo:
 │     • sincronização de workflows
 │     • cores/modelos de tarefa do período
 │     • atividades do mês (página 1)
 │     • vencidos dos 24 meses anteriores (Lista/Equipe)
 ├─ 3. Página 1 chega → lista aparece; cards ficam com "…"
 ├─ 4. Demais páginas carregam uma a uma
 │     e A CADA página são refeitas as buscas de ícones:
 │     comentários, "já cobrei", origem/data DJEN, W/P, partes
 └─ 5. Última página → cards com total exato
```
O problema: os ícones e demais buscas disputam o banco com as atividades desde o início e se repetem a cada página, atrasando a lista e os totais.

## Nova ordem proposta
```text
 1. Coordenações/papel
 2. Atividades do mês (todas as páginas)  ← prioridade única
 3. Lista e cards aparecem com os totais
 4. Depois, em segundo plano: vencidos, cores dos modelos,
    ícones (comentários, cobrança, DJEN, W/P, A), partes
 5. Sincronização de workflows por último (alguns segundos depois)
```
- Os ícones surgem logo após a lista, sem travar nada.
- Filtros que dependem de ícone (ex.: "com comentário", "origem publicação") continuam funcionando: quando um desses filtros estiver ligado, a busca correspondente é liberada imediatamente.
- Nenhuma mudança no banco, nas permissões ou nos totais.

## Detalhes técnicos
- `PainelControle.tsx`: flag `agendaPronta = !agendaQuery.isLoading && !agendaQuery.hasNextPage`; passar `enabled` para `useItensComComentarios`, `useCobrancasItens`, `useItensDePublicacao`, `useModeloTarefaItens`, `usePartesDosProcessos` e para `filtersVencidos` (`enabled: vencidosAtivo && agendaPronta`). Exceção: liberar antes se o filtro dependente estiver ativo.
- Calcular `itensParaComentarios` só quando `agendaPronta`, evitando refazer as buscas a cada página.
- `useSincronizarWorkflows`: adiar o disparo até `agendaPronta` (ou ~3 s após montar).
- Mesmo tratamento em `KanbanItensAgenda.tsx` e `DiaAgendaLateral.tsx` (W/P e partes).
- Verificar no navegador a sequência de requisições antes/depois.
