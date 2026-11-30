# Cartões do Painel de Controle mais rápidos

## O que o banco mostrou (conferido)
- Os índices que o Painel usa já existem: tarefas por data, coordenação, modelo e situação, e comentários por tarefa. Um índice novo não acelera essas buscas.
- A busca mais pesada do sistema inteiro é a que o Painel faz para saber quais tarefas têm comentário: 10.176 chamadas, média de 0,54 s e pico de 3,2 s. A causa não é falta de índice: a regra de acesso confere a permissão de cada comentário, um por um (`can_comment_tarefa`).
- A busca de modelos de tarefa por período (cor dos modelos) leva em média 0,79 s, também por causa da regra de acesso de cada tarefa.
- Os cartões só mostram o número final quando todas as partes da agenda do mês chegam, e essas buscas pesadas disputam o banco ao mesmo tempo.

## O que fazer (sem mudar nenhum resultado)
1. **Comentários**: trocar a conferência linha por linha por uma única conferência por busca, usando a mesma regra de quem pode ver a tarefa que a agenda já usa (`_agenda_tarefas_visiveis`). Quem vê a tarefa continua vendo os comentários, e quem não vê continua sem ver.
2. **Cor dos modelos**: aplicar o mesmo ajuste na busca `modelos_tarefas_periodo`.
3. **Comparação obrigatória**: rodar as buscas antiga e nova com 3 usuários de perfis diferentes (Dr. Jhonatan, Geovana Farias e um admin) e confirmar que os resultados são idênticos antes de trocar. Medir o tempo antes e depois.
4. Se depois disso os cartões ainda demorarem, o passo seguinte é a contagem pronta no banco com os mesmos filtros da lista (proposta anterior), em outra etapa.

## Detalhes técnicos
- Migração: nova função `comentarios_tarefas_resumo(p_ids uuid[])` (STABLE, SECURITY DEFINER, search_path=public) que retorna tarefa_id, created_at, autor_id e is_cobranca apenas das tarefas em `_agenda_tarefas_visiveis(auth.uid())`. A política da tabela não muda, então as outras telas continuam iguais.
- Frontend: o indicador de comentários do Painel chama a função em lotes, no lugar do `select ... in(tarefa_id)`.
- `modelos_tarefas_periodo`: mesma junção com `_agenda_tarefas_visiveis`, mantendo a assinatura.
- Registrar no AGENTS.md: os resumos do Painel usam uma conferência de visibilidade por busca, nunca uma regra por linha.
