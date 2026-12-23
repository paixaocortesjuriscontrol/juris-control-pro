# Avisos de atraso com ano 0026 — Coordenação Dra. Beatriz Costa

## Diagnóstico confirmado
- A reclamação da Jéssica Alves procede. O aviso foi enviado em 23/12/2026 às 09:00:13 (BRT) por `alertar-prazos-perdidos` e citou duas audiências pendentes gravadas com o ano **0026**, não dois prazos reais vencidos em 2026.
- Processo 1001695-95.2025.5.02.0007: audiência `108c1974-6d07-4559-8523-15eefdfed70f`, SUSTENTAÇÃO ORAL, 05/11/0026 13:15 (BRT), pendente.
- Processo 1001652-09.2025.5.02.0089: audiência `f0a75bf9-f6a4-4408-84b1-6ce0a8a8751b`, SUSTENTAÇÃO ORAL, 10/11/0026 13:00 (BRT), pendente. Há outra audiência desse processo em 10/11/2026, já concluída.
- As datas fazem parte das cinco audiências antigas com ano inválido da Coordenação Dra. Beatriz Costa. Em 03/12/2026, uma correção foi desfeita a pedido do usuário para que a equipe informasse as datas certas; portanto, este plano **não corrige nem apaga os cadastros**.
- O banco já bloqueia novos anos fora de 2000–2100. A conferência de vencimento, data-base, data fatal, recorrência, lembrete e demais datas operacionais encontrou somente estas cinco audiências; nenhuma tarefa, prazo, evento ou parcela tem ano inválido. A rotina de avisos não aplica essa mesma proteção e interpreta 0026 como vencimento muito antigo.

## Lista completa de datas inválidas
Todas estão pendentes e pertencem à Coordenação Dra. Beatriz Costa; horários em Brasília (BRT):

| Processo | Audiência | Data gravada | Hora |
|---|---|---|---|
| 0021316-53.2025.5.04.0003 | UNA TELEPRESENCIAL | 18/02/52027 | 09:00 |
| 0001200-88.2026.5.10.0111 | UNA PRESENCIAL | 26/11/20206 | 16:55 |
| 0000515-56.2026.5.19.0006 | ENCERRAMENTO DE INSTRUÇÃO | 13/02/112026 | 09:20 |
| 1001695-95.2025.5.02.0007 | SUSTENTAÇÃO ORAL | 05/11/0026 | 13:15 |
| 1001652-09.2025.5.02.0089 | SUSTENTAÇÃO ORAL | 10/11/0026 | 13:00 |

## Correção
1. Fazer `alertar-prazos-perdidos` ignorar datas fora de 2000–2100 ao selecionar tarefas/prazos, eventos e audiências para avisos de vencimento.
2. Manter os avisos normais de itens realmente vencidos e toda a lógica atual de destinatários, preferências, consolidação e canais.
3. Registrar no resultado da execução quantos registros antigos foram ignorados por data inválida, sem enviar seus dados a terceiros e sem criar outro aviso para a equipe.
4. Implantar a função; não alterar tabelas, políticas, datas ou situações das cinco audiências.

## Testes e conferência
- Ano 0026 vencido não entra no aviso; ano 2026 vencido continua entrando.
- Datas-limite por `data_fatal` e, na ausência dela, por `data_vencimento` preservam o comportamento atual.
- Eventos e audiências válidos continuam gerando aviso; registros encerrados continuam excluídos.
- Conferir a seleção da execução sem disparar e-mails reais e informar que a entrega com a conta da Jéssica só poderá ser confirmada na próxima rotina após a publicação.
