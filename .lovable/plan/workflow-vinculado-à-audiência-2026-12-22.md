# Workflow vinculado à audiência

## Objetivo

Na audiência, o advogado poderá, de forma opcional, vincular workflows de preparação (por exemplo: solicitar subsídios, preparar defesa, revisar documentos), escolhendo entre **iniciar um workflow novo** ou **vincular um que já está em andamento**.

## O que a pessoa verá

1. **Seção "Workflows vinculados" na audiência**
   - Aparece no cadastro da audiência e na ficha lateral direita, logo abaixo de "Prazos vinculados".
   - Três comandos: **Iniciar novo workflow**, **Vincular workflow existente** e, em cada linha, **Remover vínculo**.
   - Cada workflow vinculado mostra nome, situação (em andamento, concluído, cancelado), data de início e as etapas com a situação de cada uma, com atalho para abrir o workflow.
   - Uma audiência pode ter vários workflows.

2. **Iniciar novo workflow**
   - Abre em painel lateral direito sobreposto, usando o mesmo formulário de início que já existe nas telas de Processos, Análise DJEN e Painel (modelo, data de início, responsáveis por etapa).
   - Já vem com o processo e a coordenação da audiência; a data de início sugerida é a data atual e pode ser trocada.
   - Antes de confirmar, a pessoa confere a lista de etapas que serão criadas. Só depois de confirmar o workflow começa e fica vinculado à audiência.
   - Em audiência ainda não salva, o início fica reservado e só acontece quando a audiência for salva; se a pessoa cancelar o cadastro, nada é criado.

3. **Vincular workflow existente**
   - Painel lateral direito com busca dos workflows em andamento do mesmo processo (com opção de procurar em outros processos da coordenação pelo número ou nome do modelo).
   - A pessoa marca um ou mais e confirma. Nenhuma etapa é criada, avançada ou retomada por causa do vínculo.

4. **Aba Workflow da ficha**
   - Continua mostrando o workflow ao qual a audiência pertence como etapa (comportamento atual).
   - Passa a mostrar também, em bloco separado, os workflows vinculados à audiência, e o contador da aba soma os dois.

5. **Na tela de Workflows**
   - A execução mostra a audiência vinculada (título e data), com atalho para abrir a ficha.

## Regras

- O vínculo é opcional e apenas organiza: **não muda datas** de etapas, prazos ou da audiência, inclusive quando a audiência é remarcada.
- Remover o vínculo não cancela o workflow nem apaga atividades.
- Cancelar ou excluir a audiência não cancela o workflow; o vínculo deixa de existir e o workflow segue normalmente.
- Workflows travados ou antigos **não são retomados** ao serem vinculados ou ao abrir a ficha; só ação explícita na tela de Workflows.
- O mesmo workflow não pode ser vinculado duas vezes à mesma audiência; atividades já existentes não são duplicadas.
- Só é possível vincular workflows que a pessoa já consegue ver, e apenas em audiências que ela pode editar; coordenações continuam isoladas.
- Modelos desabilitados ou arquivados não aparecem em "Iniciar novo".
- Inclusão e remoção do vínculo ficam registradas no histórico da audiência.

## Detalhes técnicos

- Nova tabela `public.audiencias_workflows` (`audiencia_id`, `execucao_id`, `criado_por`, `created_at`, único por par), no mesmo padrão de `audiencias_prazos`: GRANTs, RLS exigindo que a audiência e a execução sejam visíveis ao usuário, `ON DELETE CASCADE` nos dois lados, trigger de auditoria em `auditoria_tarefas` e trigger de validação (edição da audiência permitida; mesma coordenação ou coordenação acessível).
- RPC `sincronizar_audiencia_workflows(audiencia_id, execucoes_ids)` para gravar a lista de uma vez, como `sincronizar_audiencia_prazos`.
- Novo componente `WorkflowsVinculadosAudiencia` (com handle de salvar, como `PrazosVinculadosAudiencia`), usado em `AudienciaFormSimplificado` e `EditarAudienciaDialog`.
- Início novo reaproveita `useIniciarWorkflow` / `workflowExecutor` sem mudanças na lógica de materialização; o formulário de `IniciarWorkflowDialog` é apresentado em `Sheet side="right"` nesse ponto de entrada, mantendo os demais pontos como estão.
- Leitura das etapas pelo hook compartilhado de etapas por execução (somente leitura, sem avançar fluxo); invalidação dos prefixos de workflow após salvar.
- `WorkflowItemResponsabilidade` e `useContagensFichaResponsabilidade` passam a considerar também `audiencias_workflows`.
- Regra de seleção (deduplicação, o que é incluído/removido) em função pura com testes; versão do menu e capítulo nos manuais.

## Conferência

1. Audiência nova: iniciar workflow, cancelar o cadastro → nada criado.
2. Audiência nova: iniciar workflow e salvar → execução criada uma vez e vinculada.
3. Audiência existente: vincular dois workflows em andamento → aparecem com etapas; nenhuma etapa criada.
4. Remover vínculo → workflow e atividades intactos.
5. Remarcar audiência → nenhuma data de etapa muda.
6. Vincular workflow travado → continua parado.
7. Usuário de outra coordenação não vê nem vincula workflows alheios.
8. Histórico da audiência registra inclusão e remoção.

## Ideias opcionais (fora do plano)

- Sugerir automaticamente um modelo de workflow conforme o tipo da audiência.
- Iniciar o workflow com data de início calculada a partir da data da audiência.
