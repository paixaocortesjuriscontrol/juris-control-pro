# Lembretes de audiência respeitando as preferências

## Objetivo
Corrigir os lembretes de audiência para respeitar as escolhas de cada destinatário, sem enviar mensagens durante os testes nem recuperar lembretes antigos.

## O que foi confirmado
- A rotina de audiência reúne os destinatários e envia diretamente por WhatsApp, sem consultar as preferências individuais.
- O sistema já possui preferências gerais e específicas por coordenação, além de canal WhatsApp e janela de envio em horário de Brasília.
- Existe um resolvedor compartilhado dessas preferências; os lembretes personalizados já o utilizam.
- O Teste geral atualmente apresenta lembretes sem envio como possível falha, sem distinguir a decisão de não enviar por preferência.

## Correção
1. Consultar as preferências antes de selecionar os telefones para envio.
2. Aplicar a configuração específica da coordenação da audiência; quando não existir, usar o padrão do usuário. Sem configuração gravada, seguir o padrão da tela: WhatsApp ligado e janela das 8h às 20h de Brasília.
3. Não enviar quando o usuário desligou WhatsApp, desativou os avisos da coordenação ou está fora de sua janela. O início da janela é inclusivo e o fim exclusivo, como nos lembretes personalizados.
4. Manter os destinatários atuais, o texto, as datas, as antecedências e o canal WhatsApp. Não acrescentar e-mail ou aviso no sistema, nem relacionar lembretes às opções de comentários ou reagendamento.
5. Normalizar os telefones antes de eliminar duplicados. Se duas pessoas compartilham o mesmo número e uma bloqueou o envio, não enviar para esse número.
6. Se a consulta às preferências falhar, não assumir permissão para enviar; registrar a falha e preservar a possibilidade de processamento dentro do prazo válido.

## Sem envio indevido nem falso alerta
- Manter a proteção contra envio duplicado e as regras de audiência encerrada, iniciada ou atraso superior a 30 minutos.
- Não deslocar o lembrete para outro horário nem juntar avisos bloqueados para envio posterior.
- Distinguir ausência de destinatário autorizado de falta de telefone e falha do WhatsApp.
- Antes de escolher como registrar essa distinção, conferir a estrutura e os registros reais usados pelo Teste geral. Reutilizar os registros existentes quando possível; alterar o banco somente se necessário para não confundir bloqueio por preferência com falha real.
- Não mudar preferências salvas nem reabrir o acumulado encerrado.

## Testes sem mensagens
Usar destinatários fictícios e envio simulado, sem chamar a Z-API nem executar manualmente a rotina real.

Cobrir: WhatsApp desligado; coordenação desativada; preferência específica acima do padrão; ausência de preferência; dentro e fora da janela; limites de 8h e 20h em Brasília; números iguais; erro ao carregar preferências; nenhum destinatário autorizado; falha de envio; proteção de 30 minutos e contra duplicidade.

Conferir o Teste geral para que bloqueios esperados não apareçam como defeitos. Ao final, consultar os registros reais apenas para verificar que a correção não provocou envio.

## Detalhes técnicos
- Reutilizar `carregarConfigsUsuarios` e `resolverConfig` de `_shared/config-notificacoes.ts`, propagando erros de leitura com testes de regressão para seus consumidores.
- Manter a seleção testável junto a `processar-lembretes-audiencia` e preservar a reserva atômica antes de qualquer envio.
- Ajustar a conferência em `teste_geral_sistema_banco`/`src/lib/testeGeral.ts` somente conforme a necessidade confirmada pela leitura dos dados.
- Publicar a função corrigida após os testes; não disparar a rotina como teste. A rotina agendada continua operando, respeitando as novas regras a partir da publicação.

## Fora do escopo
Novos canais, novo seletor de tipos de lembrete, mudanças nas demais notificações, recuperação de avisos antigos ou mudanças nas datas das audiências.
