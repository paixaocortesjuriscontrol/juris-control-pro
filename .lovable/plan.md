# Lembrete personalizado nas atividades

## Objetivo
Adicionar uma opção simples em qualquer tarefa, prazo, ata, audiência ou evento: **Lembrete personalizado: Sim ou Não** e, quando Sim, **Quantos dias antes?**, com opção de considerar dias úteis e feriados e prévia da data de envio. Não calcular nem alterar prazos a partir da audiência.

## 1. Opção na própria atividade
- Mostrar as opções na criação e na edição, inclusive nas fichas do painel lateral direito.
- Começar em **Não**, sem ativar lembretes nos registros existentes.
- Quando Sim, exigir um número inteiro de dias igual ou maior que zero; zero significa no próprio dia.
- Quando Sim, mostrar **Quantos dias antes?** e a opção **Considerar dias úteis e feriados**, inicialmente desmarcada.
- Desmarcada: contar dias corridos para trás, inclusive fins de semana e feriados, sem antecipação automática do lembrete. Isso não muda as regras de vencimento dos prazos.
- Marcada: contar para trás somente dias úteis, pulando sábados, domingos e feriados aplicáveis à coordenação, sem contar o dia da atividade. Usar feriados nacionais apenas quando habilitados na coordenação; não aplicar recesso automático.
- Zero dias significa a própria data da atividade em ambos os modos; não antecipar silenciosamente esse aviso.
- Mostrar **Envio previsto em DD/MM/AAAA**, atualizando a prévia ao mudar data, quantidade de dias ou opção de contagem. Não acrescentar escolha de canal, horário ou vínculo com outra atividade.
- Na contagem útil, carregar os feriados antes de apresentar a data e salvar. Se não for possível carregá-los, informar o problema em vez de mostrar uma data possivelmente incorreta.
- Referência: Data limite para tarefas e atas; Data fatal para prazos, com Data limite como alternativa quando não houver Data fatal; data da audiência para audiências; início para eventos.
- Se faltar a data de referência, informar que é necessário preenchê-la para ativar o lembrete.

## 2. Envio
- Reutilizar os canais de e-mail e WhatsApp já disponíveis, respeitando os canais habilitados e as preferências das pessoas. Não habilitar canais nem ampliar destinatários automaticamente.
- Enviar um lembrete na data configurada, no horário da rotina existente; o número informado não cria avisos diários.
- Conferir os agendamentos e as restrições de dias de envio antes de implementar, para que o lembrete personalizado não seja silenciosamente ignorado em fins de semana.
- Informar na ficha quando nenhum canal estiver disponível, sem apresentar a configuração como entrega garantida.
- Evitar duplicação com os alertas gerais e com os alertas próprios das audiências, preservando avisos gerais que tenham outra finalidade.
- **Não** desliga apenas o lembrete personalizado; não modifica as preferências gerais de avisos.
- Não enviar lembretes de atividades concluídas ou canceladas.
- Se a data da própria atividade, a antecedência ou a opção de contagem mudar, atualizar o próximo lembrete. Não alterar datas de outras atividades nem enviar avisos retroativos automaticamente.

## 3. Gravação e segurança
- Gravar a ativação, a antecedência e a opção de contagem junto à atividade, com as mesmas permissões de edição e isolamento por coordenação.
- Registrar mudanças nos campos e resultados dos envios para conferência, sem duplicar notificações de alteração.
- Controlar o envio por atividade, referência de data, antecedência, modo de contagem, destinatário e canal para evitar repetições, inclusive quando duas execuções ocorrerem simultaneamente.
- Atualizar as fichas e a agenda depois de salvar, sem recarga manual.

## Detalhes técnicos
- A leitura de `enviar-alertas-tarefas` confirmou a cobertura de tarefas, audiências e eventos, além de preferências individuais. Tarefas usam `data_vencimento`; audiências usam `data_audiencia`; eventos usam `data_inicio`.
- A leitura de `AudienciaFormSimplificado` confirmou campos de alerta existentes. Antes de implementar, mapear todos os formulários, os emissores de aviso e o esquema real para reaproveitar configurações compatíveis e não criar dois lembretes para o mesmo item.
- Acrescentar somente os campos persistentes necessários onde não houver equivalente. Conferir políticas, permissões e registros de envio antes de qualquer migração.
- Compartilhar a apresentação e a resolução da data entre criação, edição e envio, considerando horário de Brasília.
- Reaproveitar o calendário de feriados da coordenação em um cálculo regressivo compartilhado e validado também no envio. Não presumir que helpers de soma aceitam dias negativos.
- Estender as rotinas existentes, sem criar uma segunda rotina periódica paralela. Tratar atividades sem processo vinculado e recorrências de acordo com suas ocorrências, sem avisar duas vezes pelo registro-base.
- Validar autenticação das chamadas e autorização dos executores, sem ampliar acesso às atividades.
- Os vínculos simples entre audiência e prazos permanecem como estão. Ficam fora do plano o cálculo relativo à audiência e a remarcação de prazos vinculados.

## Conferência
1. Sim e Não na criação e na edição de tarefa, prazo, ata, audiência e evento, em painel lateral direito.
2. Dez dias corridos e úteis antes, zero dias em ambos os modos, passagem de mês/ano, fins de semana e feriados da coordenação em horário de Brasília; prévia igual à data usada no envio.
3. Data fatal diferente da Data limite, alternativa sem Data fatal e ausência de data.
4. Salvamento e reabertura mantendo a configuração; alteração de data, antecedência, contagem e desativação atualizando o próximo aviso.
5. Canais desligados, preferências individuais e atividade sem processo.
6. Avisos gerais e personalizados coincidentes sem duplicação; duas execuções simultâneas sem repetir entrega.
7. Concluídos/cancelados sem lembrete, recorrências sem duplicação e ausência de envio retroativo automático.
8. Permissões por coordenação e histórico das alterações e envios.
9. Feriados nacionais ligados/desligados, ausência de recesso automático e falha ao carregar o calendário sem prévia incorreta.

## Entrega
Executar os testes das regras e conferir os formulários no aplicativo. Validar envio e salvamento com acesso autorizado quando disponível, informando verificações que dependam de conta ou canal indisponível. Atualizar a versão do menu e o manual.
