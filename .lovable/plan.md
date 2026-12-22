# Prazos calculados antes da audiência

## Objetivo
Permitir que o advogado crie ou configure um prazo vinculado com antecedência à audiência, por exemplo, “10 dias antes”, escolhendo dias corridos ou úteis em cada prazo. Quando a audiência mudar, apresentar as datas propostas e perguntar quais prazos atualizar.

## 1. Configurar o prazo no painel lateral direito
- Manter a seção Prazos vinculados em destaque na audiência, com criação e seleção de vários prazos.
- Oferecer duas opções por prazo: **Data manual** e **Calcular antes da audiência**. Nenhum vínculo existente será convertido automaticamente.
- Na opção calculada, informar quantidade de dias maior que zero e escolher **Corridos** ou **Úteis**, sem presumir a escolha.
- Mostrar a data da audiência, a regra e a **Data fatal calculada**, antes de salvar. A regra se aplica à Data fatal do prazo, não à Data Fatal do cadastro do processo.
- Manter a Data limite para organização do trabalho independente, editável e sujeita às validações existentes. Não trocar silenciosamente outros campos de data.
- Permitir a configuração tanto ao criar um prazo quanto ao selecionar um existente, sempre com conferência antes de alterar a sua Data fatal.
- Continuar exigindo responsável ou envolvido; a publicação permanece opcional.

## 2. Contagem e memória do cálculo
- Contar para trás, sem incluir o próprio dia da audiência.
- Dias úteis: desconsiderar sábados, domingos e feriados aplicáveis à coordenação.
- Dias corridos: subtrair o número informado; se o resultado cair em sábado, domingo ou feriado aplicável, antecipar para o dia útil anterior, conforme a regra já definida para o sistema.
- Considerar feriados nacionais apenas quando habilitados pela coordenação e feriados próprios cadastrados. Não aplicar recesso automático de 20/12 a 20/01.
- Exibir o ajuste e a data resultante na conferência. Bloquear o cálculo se não for possível carregar o calendário necessário, em vez de calcular com informações incompletas.
- Salvar a regra, a data da audiência usada como referência e a última data calculada para consulta posterior.

## 3. Remarcar com confirmação
- Antes de confirmar mudança de data da audiência, abrir um painel lateral direito sobreposto, com cabeçalho e botões fixos e lista rolável.
- Listar cada prazo calculado, sua situação, a regra, a Data fatal atual e a proposta pela nova audiência.
- A pessoa marca quais datas deseja atualizar; nenhum prazo será alterado sem seleção explícita.
- Permitir **Salvar audiência sem alterar prazos** ou **Salvar audiência e atualizar selecionados**. Cancelar a conferência não salva a remarcação.
- Prazos de data manual ficam intactos. Prazos concluídos ou cancelados serão exibidos como não atualizáveis, sem reativação.
- Os não selecionados mantêm a data e a referência anterior; a ficha mostra que a audiência mudou e oferece nova conferência, nunca uma atualização automática ao abrir a tela.
- Se a Data fatal foi editada manualmente depois do último cálculo, destacar isso antes de permitir substituir a data.
- Aplicar a mesma conferência na edição direta da data e no comando Reagendar, inclusive nas fichas abertas pelo processo ou pela agenda.
- Diferenciar Reagendar de Nova audiência: criar uma nova audiência não move nem copia automaticamente os prazos da anterior.

## 4. Segurança, consistência e histórico
- Preservar os vínculos simples e os dados atuais; não recalcular retroativamente nenhuma atividade.
- Validar acesso à audiência e permissão de alterar cada prazo, além da coordenação e processo compatíveis.
- Um prazo poderá ter vários vínculos simples, mas apenas uma audiência de referência para o cálculo da sua Data fatal. Trocar essa referência exigirá confirmação.
- Gravar a mudança da audiência e dos prazos selecionados em uma operação consistente. Se houver conflito de edição ou falta de permissão, não apresentar sucesso parcial: informar o problema e permitir revisar a seleção, inclusive salvar somente a audiência.
- Registrar autoria, regra, datas anteriores e novas na auditoria; usar os avisos de alteração existentes, sem criar um novo canal de lembretes ou duplicar notificações.
- Atualizar agenda, ficha do prazo, ficha da audiência e atividades do processo depois de confirmar a gravação, sem exigir recarga manual.
- Remover vínculo não exclui o prazo. Para a audiência usada no cálculo, confirmar a retirada da regra e manter a última Data fatal como manual.

## Detalhes técnicos
- A leitura do código confirmou que PrazosVinculadosAudiencia usa a relação audiencias_prazos e salva os IDs por sincronizar_audiencia_prazos; o formulário de prazo já guarda data_fatal separadamente de data_vencimento.
- Reaproveitar essa relação, acrescentando somente metadados necessários à regra: antecedência, tipo de contagem, referência da audiência e última data calculada; garantir unicidade da referência calculada por prazo.
- Conferir o esquema e as políticas atuais antes da migração e estender validações, acesso de atualização e auditoria sem ampliar o acesso às atividades.
- Criar uma operação autenticada para validar e gravar a configuração e outra para confirmar a remarcação com os prazos escolhidos; recalcular no servidor e comparar versões/datas, sem confiar apenas na prévia do navegador.
- Compartilhar o cálculo regressivo entre a prévia e a validação, com testes de equivalência e calendário da coordenação. O helper atual somarDiasUteis conta para frente; não utilizá-lo com valor negativo como se contasse para trás.
- Integrar AudienciaFormSimplificado, EditarAudienciaDialog, ReagendarAudienciaDialog e PrazoDialog. Converter a conferência e o fluxo de remarcação envolvido para painel lateral direito.
- Não criar agendamento periódico: o cálculo acontece ao configurar o prazo ou confirmar a mudança da audiência.

## Conferência
1. Dez dias corridos antes da audiência, sem incluir o dia da audiência.
2. Dez dias úteis, atravessando fim de semana e feriado da coordenação.
3. Resultado em fim de semana/feriado antecipado para o dia útil anterior.
4. Passagem de mês/ano e ausência de recesso automático.
5. Vários prazos com contagens diferentes na mesma audiência.
6. Remarcação atualizando somente os selecionados; opção de manter todos e cancelamento sem salvar.
7. Prazo manual, concluído ou cancelado preservado; edição posterior da Data fatal destacada.
8. Falta de permissão, conflito entre editores e tentativa de duas referências calculadas para o mesmo prazo.
9. Criação e edição em painéis sobrepostos sem envio indevido do formulário da audiência.
10. Atualização das fichas e agenda, histórico e avisos sem duplicação.

## Entrega
Executar os testes das regras, conferir os painéis no aplicativo e validar o salvamento autenticado quando houver uma conta de teste disponível. Atualizar versão do menu e manual com o novo fluxo, informando qualquer verificação que dependa de acesso indisponível.