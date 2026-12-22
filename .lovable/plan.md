# Defesa originada de audiência

## Objetivo
Criar a opção **Defesa** para os prazos de apresentar defesa originados de uma audiência, com uma seção própria no Painel de Controle, ao lado de **Atas**. A classificação será escolhida pela pessoa, sem depender do título ou do modelo.

Este plano substitui a proposta de vincular genericamente tarefas e eventos. Não inclui vínculos de eventos nem mudanças em workflows.

## 1. Criar e vincular pela audiência
- Na seção de vínculos da audiência, permitir criar **Prazo**, **Ata** ou **Defesa** em painel lateral direito.
- **Defesa** abre o formulário completo de prazo, identificado como Defesa, com processo e coordenação da audiência preenchidos.
- **Ata** usa o cadastro de ata já existente e fica na seção Atas do sistema.
- Permitir selecionar registros existentes dessas categorias, da mesma coordenação e processo, mantendo a opção de registros sem processo.
- Mostrar tipo, título, situação, datas, responsáveis e envolvidos na seção da audiência, sem duplicar registros.
- Preservar os prazos e demais vínculos já cadastrados.

## 2. Escolha explícita de Defesa
- No cadastro e na edição do prazo, apresentar **Tipo: Prazo ou Defesa**. Ao criar pela opção Defesa da audiência, virá pré-selecionado.
- Defesa conserva todos os campos e comportamentos de prazo: data-base, limite, fatal, responsáveis, envolvidos, situação e lembrete personalizado.
- Para um prazo existente da audiência, a pessoa pode escolher Defesa na ficha e salvar; não haverá classificação automática pelo título.
- Um prazo cujo título contenha “defesa” não entra nessa seção se não estiver marcado como Defesa.
- Não converter ou reclassificar registros antigos em lote.

## 3. Seção Defesa no Painel
- Acrescentar **Defesa** ao lado de **Atas**, seguindo o mesmo padrão de seleção e contagem do Painel.
- Ao selecionar Defesa, mostrar apenas registros explicitamente classificados como Defesa, respeitando período, coordenação, pessoas, situação e demais filtros.
- Mostrar o rótulo Defesa na lista e na ficha; permitir abrir a audiência de origem pelo vínculo.
- Defesa continua sendo prazo nas regras de vencimento e nas contagens gerais de prazos. O contador Defesa é um recorte desse conjunto, não uma atividade extra.
- As visões gerais mostram cada registro uma única vez; exportações não duplicam atividades quando Prazos e Defesa são escolhidos juntos.
- Não criar lista de seleção de títulos, nem mudar a seção Atas existente.

## 4. Vínculo nos dois sentidos
- Na ficha da audiência, apresentar **Prazos e atas vinculados**, incluindo as defesas com seu rótulo próprio, logo após o título.
- Nas fichas de Defesa, Prazo e Ata, apresentar **Audiências vinculadas**, abrindo a audiência em painel lateral direito.
- Salvar a seleção de vínculos com a audiência e aguardar a atualização dos dados antes de informar sucesso. Cancelar a seleção restaura a escolha anterior.
- Atividade nova é cadastrada ao confirmar seu próprio formulário. Se a audiência for cancelada depois, o registro permanece sem vínculo; informar isso antes da criação.
- Uma falha no vínculo mantém a seleção para nova tentativa, sem criar outra atividade ou informar sucesso indevido.

## 5. Regras preservadas
- Não alterar automaticamente datas de prazos, atas ou defesas ao remarcar a audiência.
- Remover vínculo não exclui nem cancela o registro, nem remove sua classificação escolhida.
- Não alterar responsáveis, envolvidos, lembretes ou situações por causa do vínculo.
- Não iniciar nem retomar workflows.
- Exigir acesso aos dois registros, mesma coordenação e permissão de alteração dos vínculos da audiência; rejeitar outro processo quando o registro já tiver processo.
- Registrar inclusão e remoção de vínculos e alterações de classificação no histórico.

## 6. Detalhes técnicos
### Estado conferido
- Atas são identificadas por `tarefas.tipo_tarefa = ATA`; os filtros, cartões e rótulos do Painel fazem essa distinção.
- `PrazoDialog` já usa os campos comuns de `tarefas`, a conversão de tipo e o lembrete personalizado.
- O vínculo atual `audiencias_prazos` referencia `tarefas`, mas o trigger `validar_audiencia_prazo` aceita somente prazos. A seção de seleção também filtra somente prazos.
- A ficha de prazo já tem o leitor inverso `AudienciasVinculadasPrazo`.

### Implementação em ordem
1. Adicionar uma classificação explícita de Defesa em `tarefas`, com padrão não classificado para os registros existentes. Manter `tipo_registro = prazo` e os tipos técnicos de prazo, evitando perder cálculos, permissões e alertas que dependem deles. Validar que a classificação Defesa só seja gravada em prazos; ela não será derivada do título.
2. Adaptar o formulário de prazo para escolher Prazo/Defesa e preservar a classificação ao editar. Reaproveitar o formulário de ata para criação pela audiência.
3. Ampliar a validação, busca e apresentação de `audiencias_prazos` apenas para prazos (incluindo Defesa) e atas. Preservar IDs, registros, permissões e auditoria; não criar uma tabela de vínculos de eventos.
4. Adaptar o leitor inverso para aparecer também em atas. Atualizar os dados nas duas pontas após gravações.
5. Transportar a classificação até a agenda e seus caminhos de listagem, ficha, cache e exportação. Conferir os retornos das consultas e funções antes de alterar somente os que precisarem incluir o campo; preservar paginação e filtros de acesso.
6. Centralizar a identificação de Defesa em uma regra compartilhada, mantendo o tipo base prazo. Acrescentar o recorte e contador no Painel sem contagem duplicada ou mudanças na cor definida pelo modelo.
7. Atualizar versão, novidades e manuais.

## 7. Conferência
- Criar Defesa pela audiência e conferir tipo, datas, pessoas, vínculo e presença na seção Defesa.
- Criar Ata pela audiência e conferir presença em Atas, sem aparecer em Defesa.
- Criar prazo comum e conferir que não entra em Defesa.
- Título “Apresentar defesa” sem classificação não entra em Defesa; Defesa com outro título entra.
- Editar prazo existente para Defesa e verificar a atualização no Painel sem recarregar manualmente.
- Abrir a audiência pela ficha de Defesa e Ata, sempre em painel lateral direito.
- Selecionar registros existentes, cancelar seleção e tentar novamente após falha sem duplicação.
- Preservar os vínculos antigos, impedir outra coordenação/processo e gravação sem permissão.
- Remarcar audiência mantém datas, situações e lembretes dos vinculados.
- Conferir filtros, contagens e exportação: Defesa como subconjunto de Prazos, cada registro uma vez.
- Executar testes pequenos para classificação, vínculo e deduplicação, além de conferência no navegador. Identificar separadamente os testes simulados e o que depender de conta real da equipe.
