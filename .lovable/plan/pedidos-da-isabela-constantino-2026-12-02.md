# Pedidos da Isabela Constantino

## 1. Copiar o número no Monitoramento — procede
No Monitoramento (Acompanhamento Especial), o número do processo no alto do painel da direita não tem botão de copiar.
- Incluir um botão de copiar ao lado do número, igual ao das outras telas, com aviso "Número copiado".

## 2. Andamento de 28/11 do processo 3040664-97.2026.8.19.0004 sem e-mail — procede
O que houve (conferido nos registros):
- A movimentação "9 - JUNTADA DE CERTIDÃO - ALTERAÇÃO DO PRAZO - FERIADO NACIONAL EM 08/12" (28/11, 20:55) foi encontrada na rodada de 01/12 às 14:45.
- O sistema gravou a movimentação e avisou no sino às 14:46, mas essa rodada travou e foi encerrada com erro antes de enviar o e-mail. Nenhum e-mail desse processo foi registrado.
- As rodadas seguintes não reenviam, porque a movimentação já constava como encontrada. Por isso é um caso isolado: só acontece quando uma rodada cai no meio.

Correção:
- Marcar em cada movimentação quando o e-mail foi enviado.
- Em toda rodada, enviar também as movimentações que já avisaram no sino mas ainda não tiveram e-mail (sem repetir as já enviadas e sem incluir as retroativas, como hoje).
- Enviar agora, uma única vez, o e-mail pendente dessa movimentação para santander.civel.escritorio@paixaocortes.com.br.

## 3. 1.446 pendentes x 855 somando dia a dia — procede em parte
Na Santander Cível ainda há publicações não lidas com data de 03/11 a 26/11 (cerca de 1.170 ainda marcadas como não lidas; parte já foi lida por alguém da equipe). Ou seja, novembro até o dia 26 não está totalmente zerado, e o total "todos os dias" soma esses dias anteriores, que não aparecem quando ela olha só 27, 30, 01, 02 e 03.

Passos:
- Refazer a contagem exatamente como a tela faz para o usuário da Isabela e confirmar que a diferença de 591 vem desses dias.
- Gerar uma planilha com as 591 por data, processo e tribunal para ela conferir.
- Só depois da confirmação dela: marcar essas publicações como lidas (com cópia de segurança, só da Santander Cível, sem avisos).
- Se a diferença não fechar com esses dias, investigar a contagem da tela antes de qualquer alteração.

## Detalhes técnicos
- `src/pages/Monitoramento.tsx` (~linha 1004): botão copiar com `navigator.clipboard` + toast.
- Migration: coluna `acompanhamento_especial_eventos.email_enviado_em timestamptz`; preencher para eventos antigos já notificados (exceto o do caso) para não reenviar histórico.
- `supabase/functions/judit-acompanhamento-especial/index.ts`: o envio consolidado passa a buscar eventos do processo com `notificou_em` não nulo, `retroativo=false` e `email_enviado_em` nulo; após envio OK grava `email_enviado_em`. Execução 17:45 UTC de 01/12 terminou `status=erro` (reaper às 17:54).
- Contagem DJEN: comparar `count_djen_publicacoes_unificadas` com os filtros da tela vs. agrupamento por `data_publicacao`; considerar `publicacoes_djen_leituras` por usuário.
