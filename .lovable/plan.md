# Reduzir a consulta de comentários sem criar uma tabela paralela

## Diagnóstico confirmado

- A função `resumo_comentarios_itens` já foi otimizada para conferir permissão apenas nas atividades que realmente têm comentários. Em 21/12/2026, entre 16h10min39s e 16h11min10s (horário de Brasília), oito chamadas reais tiveram média de 10,82 ms. A amostra é pequena, mas não indica mais a lentidão histórica.
- No uso normal, a consulta geral do Painel só começa depois que a agenda terminou de carregar. Portanto, removê-la não antecipa a primeira exibição da agenda; apenas reduz trabalho posterior e possível concorrência com outras telas.
- Existe duplicidade: o Painel consulta os comentários de todos os itens carregados, enquanto a Lista consulta novamente apenas as 50 linhas da página exibida. Kanban e outras visões também possuem consultas próprias.
- Um simples indicador `tem_comentario` nas tarefas não substitui a consulta atual. O Painel também usa autoria (`meu`, `outros`, `ambos`), cobrança e a data do comentário em ocorrências recorrentes; eventos e audiências possuem tabelas próprias.

## Decisão recomendada

Não remover o balãozinho nem o filtro de comentários e não criar uma tabela ou coluna de resumo agora. Eliminar somente a consulta geral duplicada quando a visão aberta já consulta os comentários dos itens exibidos.

Como exemplo, uma Lista com 3.000 tarefas carregadas precisa hoje de até seis lotes de 500 IDs no Painel, além da consulta das 50 linhas visíveis. Sem o filtro de comentários, ficará apenas a consulta da página. O ganho principal será menos chamadas e menos trabalho simultâneo, não uma promessa de reduzir os cerca de 11 ms de cada lote.

## Alterações

1. **Separar a necessidade do resumo geral dos demais indicadores**
   - Manter a coleção atual de itens para cobranças e origem em publicações.
   - Criar uma condição própria para o resumo geral de comentários, sem interromper esses outros indicadores.

2. **Evitar a duplicidade por visão**
   - Na Lista, sem filtro `Comentários = com/sem`, usar somente a consulta já existente das 50 linhas visíveis.
   - No Kanban, na Equipe e nas demais visões com consulta própria, não repetir o resumo geral no Painel.
   - No Calendário, manter o resumo geral, pois seus balõezinhos ainda dependem dele.

3. **Preservar o filtro completo**
   - Quando o usuário escolher `Comentários = com` ou `sem`, consultar todos os itens necessários ao filtro, inclusive vencidos e detalhamentos ativos.
   - Enquanto esse resumo estiver carregando, não tratar ausência temporária de dados como `sem comentário`; evitar lista ou contagens incorretas.
   - Manter as regras de autoria, cobrança e comentários por dia em séries recorrentes.

4. **Manter a atualização após novos comentários**
   - Conservar a invalidação das consultas quando um comentário for incluído, alterado ou excluído.
   - Não aumentar o tempo de cache nesta mudança.

## Verificações

- Lista sem filtro: nenhuma chamada geral do Painel; apenas a consulta das 50 linhas, com balõezinhos e cores preservados.
- Lista com filtro `com` e `sem`: resultados e contagens corretos, sem considerar itens errados durante o carregamento.
- Calendário: balõezinhos continuam aparecendo nos dias corretos, inclusive em ocorrências recorrentes.
- Kanban e Equipe: indicadores continuam corretos sem a chamada geral duplicada.
- Novo comentário: indicador atualiza sem recarregar manualmente a página.
- Testes da condição de necessidade da consulta e comparação da quantidade de chamadas antes e depois em uma lista com mais de 500 atividades.
- Conferência da compilação e dos registros de desempenho após a publicação, sem afirmar ganho de tempo que não tiver sido medido.

## Detalhes técnicos

- Alterar principalmente `src/pages/PainelControle.tsx`, mantendo `useItensComComentarios` e `resumo_comentarios_itens` para os casos em que são necessários.
- Não alterar tabelas, colunas, gatilhos, políticas de acesso, comentários existentes ou a função do banco.
- Não mudar Minhas Responsabilidades ou outras telas nesta etapa sem antes verificar suas próprias condições de exibição.

## Ideia opcional para o futuro

Se as medições voltarem a mostrar gargalo mesmo sem duplicidade, avaliar uma tabela de resumo por tipo, item e dia, mantida por gatilhos e com carga inicial dos comentários existentes. Ela precisaria representar autores e cobrança, não apenas um booleano. Essa alternativa aumenta escrita, sincronização e risco de divergência e não se justifica pelas medições atuais.
