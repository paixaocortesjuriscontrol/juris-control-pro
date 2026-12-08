# Análise DJEN: ordenação e "marcar como não lida"

## O que muda para a equipe
1. **Ordenar por** — novo seletor ao lado dos filtros da lista, com as opções:
   - Capturadas mais recentes (padrão atual)
   - Capturadas mais antigas
   - Disponibilizações mais recentes
   - Disponibilizações mais antigas
   - Publicações mais recentes
   - Publicações mais antigas
   - Número do processo
   A escolha fica guardada para cada usuário e vale em todas as páginas da lista (a ordem é aplicada antes da paginação, então a página 2 continua a sequência da 1).
2. **Marcar como não lida** — em cada publicação lida aparece a ação "Marcar como não lida" (também para várias selecionadas). Ela apaga apenas a leitura de quem clicou: a publicação volta para "Não lidas" só para essa pessoa; a leitura dos colegas continua como está e ninguém consegue desfazer a leitura de outro.

## Situação atual (conferida)
- A leitura já é registrada por pessoa (registro de leituras com uma linha por usuário), e a lista "Não lidas" já usa a leitura de quem está vendo. A regra de segurança já só permite apagar a própria leitura.
- Hoje só existe "desfazer a última ação" da sessão, que além de apagar a leitura do usuário também desmarca o indicador geral de leitura da publicação — isso afeta os outros. A nova ação não mexe nesse indicador geral.
- A lista vem sempre ordenada pela data de captura, mais recente primeiro.

## Detalhes técnicos
- Migração: nova versão de `get_djen_publicacoes_unificadas` (e da versão Servidor `get_djen_publicacoes_servidor_unificadas`) com `p_ordem text DEFAULT 'captura_desc'`, aplicando o ORDER BY em `final_rows` antes de LIMIT/OFFSET (whitelist de valores; número do processo ordenado pelos dígitos normalizados; empate por `created_at DESC, id`). Sem mudança de tabelas nem de políticas.
- `usePublicacoesDjenUnificadas` / `usePublicacoesDjenServidorUnificadas`: incluir `ordem` no queryKey e no RPC; caminhos sem RPC (descartadas, pautas DEJT) ordenam com `.order()` equivalente.
- Ação "Marcar como não lida": `delete` em `publicacoes_djen_leituras` com `usuario_id = auth.uid()` para os ids/tabela de origem (inclui cópias relacionadas da mesma publicação deduplicada), depois `await invalidateQueries` de `publicacoes-unificadas`, stats e contadores. Não altera a coluna `lida` geral.
- "Desfazer última ação" passa a seguir a mesma regra (não desmarcar a coluna `lida` geral), para não apagar a leitura dos colegas.
- Teste pequeno da regra de ordenação (mapeamento opção → critério) ao lado dos testes existentes.
