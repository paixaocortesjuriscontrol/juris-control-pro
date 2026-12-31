# Corrigir os lembretes de audiência por WhatsApp, sem enviar nada

## O que encontrei (31/12/2026, 20:55 de Brasília)

- Cada audiência cadastrada ganha três lembretes: 1 dia, 1 hora e 15 minutos antes.
- A rotina roda a cada minuto, mas lê só **50 lembretes pendentes, sem ordem**, entre 5.889. Ela vem relendo sempre os mesmos 50, que são de audiências futuras, e nunca chega nos que estão na hora.
- **Último envio: 10/12/2026 às 08:40.** Desde então, 411 lembretes de audiências que já aconteceram deixaram de ser enviados.
- Dos 5.889 pendentes: 2.604 são de audiências que já passaram; 366 são de audiências futuras canceladas, concluídas, tratadas ou reagendadas; 2.919 são de audiências futuras válidas.
- **Nenhum lembrete está na hora de envio agora** nem nos próximos 7 dias. O primeiro vence em 10/01/2027 às 12:00 (audiência de 11/01/2027 às 12:00).

## Como entendi o seu pedido

Consertar a rotina sem disparar nenhuma mensagem de WhatsApp por causa do conserto: nada de mensagens atrasadas, nada de lembrete de audiência que já passou. Os lembretes voltam a sair normalmente, na hora certa, a partir do próximo que vencer (10/01/2027). Se você quiser que os lembretes fiquem desligados também daqui para frente, me diga ao rejeitar o plano.

## O que vou fazer

**1. A rotina passa a buscar só o que está na hora**
Em vez de 50 pendentes quaisquer, ela pega os lembretes cujo horário de envio já chegou, do mais antigo para o mais novo, apenas de audiências pendentes ou confirmadas que ainda não começaram.

**2. Trava contra mensagem atrasada**
Lembrete com mais de 30 minutos de atraso, ou de audiência que já começou, é encerrado sem enviar. Assim, se a rotina ficar parada de novo e voltar, ela não despeja mensagens velhas ("Faltam 15 minutos" depois da audiência).

**3. Limpeza do acumulado, sem envio**
Com backup antes, encerro sem enviar os 2.604 lembretes de audiências passadas e os 366 de audiências futuras canceladas, concluídas, tratadas ou reagendadas. Eles ficam marcados como encerrados sem data de envio, para não se confundirem com os realmente enviados. Os 2.919 de audiências futuras válidas ficam intactos.
A própria rotina passa a fazer essa limpeza a cada execução, direto no banco.

**4. Conferência sem envio**
- Antes de publicar a rotina, confirmo de novo que não há nenhum lembrete na hora de envio; se houver, paro e te aviso.
- Depois, acompanho as execuções seguintes e confirmo: zero mensagens enviadas, fila só com audiências futuras válidas.
- Teste automático da regra "na hora / atrasado / audiência já começou / audiência cancelada".

**5. Teste geral**
A conferência "Avisos" do botão Teste geral passa a acusar também lembrete de audiência que ficou sem envio, para esse problema não passar despercebido outra vez.

## O que não muda

- Texto da mensagem, quem recebe e os horários (1 dia, 1 hora, 15 minutos).
- Lembretes personalizados por atividade (outro mecanismo, não tocado).
- Datas e situações das audiências.
- Os 411 lembretes perdidos desde 10/12 não são reenviados.

## O que não consigo confirmar daqui

Se o WhatsApp do escritório (Z-API) está conectado. Só o primeiro envio real, em 10/01/2027 às 12:00, mostra isso. Se quiser, depois eu incluo no Teste geral uma conferência da conexão do WhatsApp.

## Detalhes técnicos

- Migration: função `lembretes_audiencia_devidos(p_limite int)` (SECURITY DEFINER, só `service_role`) que devolve os lembretes com `data_audiencia - minutos_antes <= now()`, `status in ('pendente','confirmado')`, `lembrete_dias is null`, ordenados pelo horário de envio; e `encerrar_lembretes_audiencia_vencidos()` que marca `enviado = true`, `enviado_em = null` para audiência passada, situação encerrada ou atraso acima do limite.
- `processar-lembretes-audiencia/index.ts`: troca o `select ... limit(50)` pelas duas chamadas; regra de envio em `regras.ts` (`decidirLembrete(agora, dataAudiencia, minutosAntes, status)` → `enviar | aguardar | encerrar`) com `regras_test.ts`.
- Limpeza inicial: backup dos ids em `/mnt/documents/.lovable/` e `UPDATE` restrito a `enviado = false` com as mesmas condições; contagens antes/depois.
- `teste_geral_sistema_banco`: `lembretes_parados` passa a contar também lembretes vencidos nas últimas 24 h encerrados sem envio por atraso.
- Sem mudança de tabela; sem alteração nas rotinas agendadas.
