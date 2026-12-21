# Lentidão ao abrir a ficha do processo

## O que encontrei

A ficha do processo em si é leve: a leitura dos dados do processo leva em média 0,085 segundo. Ela fica lenta quando o banco está ocupado com outra coisa, e os picos dessa mesma leitura chegam a 2,7 a 4 segundos.

O que ocupa o banco é a consulta que descobre **quais atividades têm comentário** (o balãozinho "C" no Painel de Controle, Minha Agenda, Minhas Responsabilidades e na lateral do processo):

- Desde 01/12/2026 ela rodou 188 mil vezes e consumiu cerca de 41 horas de processamento do banco. A segunda consulta mais pesada do sistema consumiu 10,7 horas.
- Às 15h52 de 21/12/2026 (BRT), dois minutos depois da sua tela, havia 54 dessas consultas rodando ao mesmo tempo. Um minuto depois, nenhuma. São rajadas: quando alguém abre o Painel, o sistema dispara dezenas de pedidos de uma vez e todo o resto fica na fila, inclusive a ficha do processo.
- Motivo do peso: para cada lote de 500 atividades, o banco confere a permissão da pessoa em todas as 500, uma a uma, e só depois olha quais têm comentário. Em um teste com usuário que não é administrador, um lote levou 7,7 segundos. Conferindo a permissão só das que têm comentário (166 das 500), o mesmo lote levou 0,1 segundo, com o mesmo resultado.

Não consigo provar que a sua tela das 15h50 travou exatamente por uma dessas rajadas, porque não há registro por pedido naquele instante. É a causa mais forte que os números mostram.

A segunda consulta mais pesada é a **busca de processos** do topo da tela (e dos formulários de tarefa, evento e vínculo): 11,7 mil buscas, média de 3,3 segundos cada.

## O que vou fazer

1. **Consulta dos comentários mais leve.** Reescrevo a função do banco para olhar primeiro quais atividades têm comentário e conferir a permissão só dessas. As regras de quem pode ver comentário não mudam, e o resultado devolvido é o mesmo. Exige uma alteração no banco (uma função), que você aprova antes de aplicar.
2. **Sem rajadas.** As telas passam a pedir os lotes de indicadores (comentários, cobranças, origem em publicação, workflow, acompanhamento) poucos de cada vez, em vez de todos juntos. O balãozinho pode aparecer uma fração de segundo depois em agendas muito grandes; em troca, uma pessoa abrindo o Painel não trava as outras telas.
3. **Busca de processos.** Meço a busca com exemplos reais (número completo, parte do número, nome da parte). Se a medição confirmar que ela varre todos os processos a cada busca, crio os índices de texto que faltam. Não mudo o que a busca encontra nem a ordem dos resultados.
4. **Conferência.** Depois de aplicar, comparo o resultado da função nova com o da antiga para os mesmos itens e usuários (administrador, coordenador, advogado e assistente) e meço de novo o tempo e a quantidade de consultas simultâneas. Aviso os números.
5. Versão do menu, manual e anotações.

## O que não muda

- Nenhum dado é alterado ou apagado.
- Permissões, regras de comentário e o que cada pessoa enxerga ficam iguais.
- A ficha do processo, o Painel e as listas continuam com as mesmas informações.

## Detalhes técnicos

- `resumo_comentarios_itens(_tipo, _ids)`: nos ramos `tarefa` e `audiencia`, trocar `ok AS (SELECT ... WHERE can_comment_*(...))` sobre todos os ids por: `com AS (SELECT DISTINCT fk FROM comentarios_* WHERE fk = ANY(_ids))`, depois `ok AS (SELECT fk FROM com WHERE can_comment_*(_uid, fk))`, e a agregação por item e dia (Brasília) sobre `ok`. Mesma assinatura, mesmo retorno, `STABLE SECURITY DEFINER`, `search_path = public`. O ramo `evento` fica como está.
- Medição feita: usuário não administrador com mais tarefas, 500 ids das coordenações dele: 7.707 ms (atual) contra 108 ms (proposto).
- `src/lib/consultaIndicadores.ts` (`consultarIndicadoresEmLotes`): trocar o `Promise.all` de todos os lotes por execução com limite de simultâneos (3), mantendo a chave de cache por lote e a ordem das respostas; atualizar `consultaIndicadores.test.ts` com teste do limite. Vale para os cinco hooks que usam o helper.
- Busca: `EXPLAIN (ANALYZE, BUFFERS)` de `buscar_processos_global`. A função usa `ILIKE '%termo%'` em oito colunas e `regexp_replace(...) ILIKE` em quatro, ordenando por `created_at`. Se confirmar varredura sequencial, índices GIN `pg_trgm` nas colunas de texto e nas expressões só de dígitos, via migração (`CREATE INDEX`, sem `CONCURRENTLY`), e nova medição.
- Migrações pela ferramenta de migração; nada de edição direta de dados.

## Ideias opcionais

- Reaproveitar os lotes de comentários entre Painel, Lista e Kanban, que hoje montam lotes diferentes para as mesmas atividades e repetem a consulta.
- Abrir a ficha do processo mostrando o cabeçalho assim que o processo chega, sem esperar os dados ligados (cliente, pasta, advogado).
