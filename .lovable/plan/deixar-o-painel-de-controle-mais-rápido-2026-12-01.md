# Deixar o Painel de Controle mais rápido

As buscas da agenda já estão rápidas (cerca de 0,15 s por página). O que mais pesa hoje são três consultas que rodam junto com o Painel, porque ficam no menu e no cabeçalho:

| Consulta | Onde roda | Tempo médio | Pico |
|---|---|---|---|
| Contadores do menu Monitoramento | Menu lateral, a cada 2 minutos | 0,59 s | 4,6 s |
| Lista de notificações | Sino do cabeçalho | 0,55 s | 5,6 s |
| Datas das publicações DJEN | Atividades com publicação | 0,13 s | 0,7 s |

## O que fazer

1. **Notificações:** criar um índice por pessoa e data. Hoje o banco percorre todas as notificações da pessoa para pegar as mais recentes. O resultado continua igual.
2. **Contadores do Monitoramento:** medir a consulta e deixá-la mais leve com índice ou uma contagem mais simples. Também passar a atualizar a cada 5 minutos, e não a cada 2, e só com a aba aberta. Os números continuam os mesmos.
3. **Datas DJEN:** buscar as datas só quando a atividade tiver publicação, e guardar o resultado enquanto a pessoa navega pelos meses.
4. **Conferir:** medir de novo as mesmas consultas e comparar com os tempos acima.

## Detalhes técnicos

- Migration: `CREATE INDEX idx_notificacoes_usuario_created ON notificacoes (usuario_id, created_at DESC)`.
- `get_monitoramento_counts`: rodar EXPLAIN ANALYZE, criar índice parcial para não lidas e divergências pendentes conforme o plano, mantendo o mesmo escopo de acesso (SECURITY/RLS intactos).
- `useMonitoramentoCounts.ts`: `refetchInterval: 300_000`, `refetchIntervalInBackground: false`, `staleTime: 120_000`.
- Lookup `publicacoes_djen.id = ANY(...)`: localizar o hook, filtrar ids nulos, dividir em lotes, `staleTime` de 10 min por id.
- Nenhuma regra de visibilidade da agenda muda.
