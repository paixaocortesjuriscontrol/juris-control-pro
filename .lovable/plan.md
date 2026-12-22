# Atividades vinculadas à audiência

## Objetivo
Ampliar o vínculo com audiências para **Tarefas, Atas, Prazos e Eventos**, incluindo os tipos personalizados de tarefa. Manter todos os prazos já associados.

## 1. Ficha da audiência
- Substituir a seção **Prazos vinculados** por **Atividades vinculadas**, na mesma posição: logo após o título, antes de data e horário.
- Manter **Workflows vinculados** como seção separada.
- Permitir várias atividades por audiência, com **Selecionar atividade existente** e **Criar nova atividade**.
- Mostrar em cada linha o tipo, título, situação, datas pertinentes, responsáveis e envolvidos, com acesso à ficha completa e **Remover vínculo**.
- Todas as janelas de seleção, criação e detalhes abrem sobrepostas à direita.

## 2. Seleção e criação
- Busca paginada por título, com filtro **Todas, Tarefas, Atas, Prazos e Eventos**.
- Por padrão, listar atividades do mesmo processo e coordenação da audiência. Manter a opção de selecionar atividades sem processo da mesma coordenação.
- Não permitir vincular uma atividade de outro processo ou coordenação, nem repetir a mesma atividade na mesma audiência.
- Para criar, escolher o tipo e abrir seu formulário completo, com processo e coordenação preenchidos. Tarefas e atas conservam seus modelos e preenchimentos próprios; prazos e eventos usam seus formulários correspondentes.
- A seleção de vínculos só é gravada ao salvar a audiência. Cancelar a seleção restaura a escolha anterior.
- Uma atividade nova é cadastrada ao confirmar seu formulário. Se a audiência for cancelada depois, a atividade permanece cadastrada, sem vínculo; apresentar esse aviso antes de criar.
- Se o salvamento dos vínculos falhar, manter a seleção e informar a falha, permitindo tentar novamente sem criar a atividade em duplicidade.

## 3. Fichas das atividades
- Mostrar **Audiências vinculadas** também nas fichas de tarefas, atas e eventos, além dos prazos.
- Abrir a audiência vinculada em painel lateral direito.
- Atualizar as duas pontas após salvar ou remover um vínculo, aguardando a atualização antes de apresentar sucesso.

## 4. Regras preservadas
- O vínculo apenas organiza: não altera datas, situações, responsáveis, envolvidos nem lembretes.
- Remarcar a audiência não recalcula nem move as atividades vinculadas.
- Remover um vínculo não exclui nem cancela a atividade.
- Não iniciar ou retomar workflows por causa desse vínculo.
- Vincular não concede acesso adicional à atividade. Exigir acesso aos dois registros e permissão para alterar os vínculos da audiência.
- Registrar inclusão e remoção no histórico da audiência, identificando o tipo e título da atividade.

## 5. Detalhes técnicos
### Estado conferido
- `PrazosVinculadosAudiencia` atende ao cadastro e à edição de audiências; a busca e `erroVinculoAudienciaPrazo` restringem a seleção a prazos.
- O vínculo atual usa `audiencias_prazos`, que referencia `tarefas`. O trigger `validar_audiencia_prazo` também rejeita outros tipos.
- As regras de acesso de `audiencias_prazos` exigem visibilidade da audiência e da tarefa. A validação adicional exige edição da audiência e autorização de agendamento.
- Eventos ficam em `eventos_agenda`, separadamente de tarefas, e têm regras próprias de visualização e edição.
- `AudienciasVinculadasPrazo` aparece atualmente em `PrazoDialog`. Os formulários de tarefa e evento aceitam apresentação interna e retorno do ID criado.

### Implementação
1. Generalizar a validação dos vínculos em `audiencias_prazos` para qualquer registro de `tarefas`, preservando sua estrutura, os vínculos existentes e a compatibilidade da função antiga. Manter as checagens de processo, coordenação e permissão.
2. Criar `audiencias_eventos` com referências à audiência e ao evento, autor e datas de criação/atualização, unicidade do par e índices. Incluir concessões explícitas, proteção por usuário, validação e auditoria equivalentes às dos vínculos de tarefas, sem ampliar as políticas de `eventos_agenda`.
3. Criar uma função de sincronização conjunta dos vínculos de tarefas e eventos. Conferir autorização e validar toda a seleção antes de gravar; se um vínculo falhar, nenhuma alteração de vínculos dessa operação é aplicada. A criação da audiência e das atividades continua sendo uma etapa separada, com falhas comunicadas sem sucesso falso.
4. Generalizar a seção e o leitor inverso, usando identidade composta por origem e ID, para não confundir tarefas e eventos. Reaproveitar os formulários existentes e acrescentar apenas os parâmetros necessários ao contexto da audiência.
5. Separar as leituras paginadas das duas fontes e combinar os resultados com ordenação estável e paginação correta; carregar pessoas em lotes, sem endereços com listas extensas de IDs.
6. Atualizar os caminhos de criação, edição e fichas laterais das atividades, bem como a atualização dos dados nas duas pontas.
7. Atualizar versão, histórico de novidades e manuais relacionados.

## 6. Conferência
- Prazo já vinculado continua visível e pode ser aberto/removido após a ampliação.
- Selecionar tarefa comum, tarefa de tipo personalizado, ata, prazo e evento; todos aparecem com o tipo correto.
- Criar cada um dos quatro tipos pela audiência e confirmar processo, coordenação e ausência de duplicação ao tentar novamente.
- Impedir duplicidade por origem e ID.
- Rejeitar outro processo/coordenação e usuário sem permissão, inclusive pela função de salvamento.
- Aceitar atividade sem processo da mesma coordenação.
- Cancelar seleção não altera os vínculos; cancelar audiência não apaga atividade recém-criada.
- Uma seleção inválida não grava parcialmente os vínculos de tarefas e eventos.
- Remover vínculo mantém a atividade e atualiza a ficha inversa.
- Remarcar audiência mantém datas, situações e lembretes das atividades.
- Conferir navegação e salvamento em painéis à direita, inclusive paginação com muitas atividades.
- Executar testes pequenos das regras e conferência no navegador. Caso não haja conta real disponível, identificar explicitamente o que foi conferido com respostas simuladas e o que depende de validação pela equipe.
