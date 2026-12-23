# Vários lembretes personalizados por atividade

## Objetivo
Permitir que tarefas, atas, prazos, audiências e eventos tenham vários lembretes, como no Google Agenda. Exemplo para uma audiência: avisar 10 dias antes, 3 dias antes e no próprio dia.

## Situação confirmada
- O componente `LembretePersonalizadoCard` e o hook `useLembretePersonalizado` tratam apenas uma antecedência e uma opção de dias úteis por atividade.
- A rotina `processarLembretesPersonalizados` também processa apenas esse único aviso.
- O envio já respeita os canais da coordenação, as preferências e os horários de cada pessoa, não envia para atividades encerradas e evita repetição por reserva no histórico.
- A consulta à base atual encontrou zero lembretes personalizados gravados em tarefas, audiências e eventos; ainda assim, a migração preservará qualquer registro existente em outros ambientes.

## Alteração para o usuário
1. Manter **Lembrete personalizado: Sim/Não** nos formulários atuais, dentro do painel lateral direito quando essa já for a apresentação da ficha.
2. Ao escolher **Sim**, mostrar o primeiro lembrete e o botão **Adicionar outro lembrete**.
3. Cada lembrete terá:
   - **Quantos dias antes?**, aceitando números inteiros de 0 a 3660; zero continua significando no próprio dia.
   - **Considerar dias úteis e feriados**, individualmente.
   - **Envio previsto em DD/MM/AAAA**, recalculado pela regra existente quando a atividade, a antecedência ou a coordenação mudar.
   - Um comando para remover somente aquele lembrete.
4. Impedir dois lembretes exatamente iguais na mesma atividade e avisar antes de salvar uma configuração incompleta.
5. Ao escolher **Não**, remover todos os lembretes somente após a confirmação de salvamento da atividade; fechar ou cancelar a ficha não altera nada.
6. Manter os destinatários, canais e preferências atuais. Cada lembrete será enviado na sua data, sem criar atividades, alterar vencimentos ou vincular o cálculo a uma audiência.

## Persistência e compatibilidade
1. Guardar a lista na própria atividade, em `lembretes_personalizados` (`jsonb`), nas tabelas `tarefas`, `audiencias_detectadas` e `eventos_agenda`, para que a atividade e todos os seus avisos sejam salvos juntos pelas permissões já existentes.
2. Validar no banco a estrutura da lista, os limites de antecedência e a ausência de duplicadas.
3. Preservar `lembrete_dias` e `lembrete_uteis` como espelho do primeiro lembrete para compatibilidade com os filtros que suspendem os alertas gerais. O trigger sincronizará a lista e os campos antigos também quando apenas um deles for alterado.
4. Converter um eventual lembrete antigo no primeiro item da lista. Não apagar histórico de avisos nem reenviar lembretes já entregues.
5. Atividades recorrentes manterão todos os lembretes em cada ocorrência; cancelar, concluir ou reagendar uma ocorrência continuará seguindo as regras atuais.

## Envio
1. Adaptar `processarLembretesPersonalizados` para percorrer todos os avisos de cada atividade, usando a antecedência e a opção de dias úteis de cada um.
2. Manter a confirmação da data pelo cálculo do banco e a reserva única por atividade, ocorrência, configuração, destinatário e canal, evitando duplicidade mesmo com execuções simultâneas.
3. Não enviar avisos retroativos quando um lembrete novo for criado para uma data de envio que já passou.
4. Preservar a suspensão dos alertas gerais enquanto houver pelo menos um lembrete personalizado, para não duplicar avisos.

## Verificação
1. Testes da interface: adicionar, editar e remover avisos; reabrir a ficha com a lista salva; impedir duplicados; calcular prévias diferentes para dias corridos e úteis.
2. Testes do envio: dois ou mais lembretes disparam nas datas corretas; cada destinatário e canal recebe uma vez; execuções simultâneas não repetem; atividades encerradas não disparam; recorrências preservam todos os avisos; o formato antigo continua funcionando.
3. Conferência no navegador com respostas simuladas em prazo, tarefa/ata, audiência e evento, incluindo o salvamento da lista e a retirada de apenas um aviso.
4. Publicar as funções afetadas, atualizar a versão e os manuais e informar que a validação com conta real da equipe continua necessária após a publicação.

## Fora do escopo
- Não alterar prazos, datas fatais, datas de audiências ou workflows.
- Não criar integração com o Google Agenda; apenas reproduzir a possibilidade de vários avisos.
- Não mudar destinatários, canais, preferências individuais ou horários de envio.
