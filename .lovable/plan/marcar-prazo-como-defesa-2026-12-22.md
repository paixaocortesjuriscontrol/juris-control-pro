# Marcar prazo como Defesa

## Objetivo
Adicionar apenas a opção **É uma defesa? Sim/Não** ao prazo e a aba/filtro **Defesas** no Painel de Controle, ao lado de Atas. Não criar um novo tipo de atividade nem ampliar os vínculos com audiências.

## 1. Marcação no prazo
- Mostrar **É uma defesa? Sim/Não** no cadastro e na edição do prazo, inclusive quando aberto pela audiência ou em painel lateral direito.
- Começar em **Não** nos novos prazos; ao editar, mostrar a escolha salva.
- A pessoa pode marcar ou desmarcar um prazo existente e salvar normalmente.
- Não identificar pelo título ou pelo modelo, nem marcar registros antigos automaticamente.
- O registro continua sendo um prazo: título, datas, pessoas, situação, modelo, cor e lembrete permanecem iguais.

## 2. Aba Defesas
- Acrescentar **Defesas** ao lado de Atas no Painel, com contador e seleção no mesmo padrão.
- Mostrar somente os prazos marcados como Defesa, com o processo/caso correspondente em cada linha, respeitando todos os demais filtros e permissões, inclusive situação. Não listar todas as outras atividades desses processos.
- Desmarcar a opção retira o prazo da aba Defesas após salvar, sem excluir o registro.
- Defesa é um recorte dos prazos: continua na visão geral e em Prazos, sem duplicar registros ou somar uma atividade extra aos totais.
- Não criar seleção de títulos, formulário separado ou mudança na seção Atas.

## 3. O que não muda
- Vínculos atuais com audiências, criação de prazos pela audiência e acesso à audiência vinculada ficam como estão.
- Não acrescentar vínculo de atas ou eventos, nem alterar workflows.
- Não recalcular datas ao remarcar a audiência.
- Não modificar situações, responsáveis, envolvidos, lembretes ou modelos por causa da marcação.

## 4. Detalhes técnicos
1. Conferir os campos e retornos atuais de `tarefas` e das consultas de agenda; acrescentar somente o indicador booleano `eh_defesa`, com padrão falso, para persistir a escolha. Preservar as regras de acesso existentes e validar que a marcação se aplica a prazos.
2. Integrar o controle Sim/Não em `PrazoDialog`, sem alterar `tipo_tarefa` ou `tipo_registro`. Salvar apenas a mudança solicitada e registrar a alteração no histórico existente.
3. Fazer o indicador chegar ao Painel pelo caminho mais curto compatível com as consultas e o cache atuais. Manter paginação e isolamento por coordenação; não carregar listas extensas de IDs em endereços.
4. Adicionar o filtro e contador Defesas, como subconjunto dos prazos, aguardando a atualização dos dados após salvar. Não mudar as cores dos modelos nem os totais gerais.
5. Atualizar versão, novidades e instrução breve nos manuais pertinentes.

## 5. Conferência
- Prazo novo começa em Não; marcar Sim, salvar e reabrir conserva a escolha.
- Prazo marcado aparece em Defesas; desmarcar o retira após salvar sem apagar nada.
- Título com a palavra defesa sem marcação não entra; prazo marcado com outro título entra.
- Conferir criação e edição pelo Painel e pela audiência, nos painéis à direita.
- Conferir período, coordenação, pessoas e situação no filtro Defesas, mostrando o processo correspondente e não outras atividades do mesmo caso.
- Conferir que o registro permanece em Prazos e aparece uma única vez na visão geral, sem aumento artificial dos totais.
- Verificar que datas, lembretes, modelos e vínculos permanecem inalterados.
- Executar testes pequenos das regras e conferência no navegador, distinguindo testes simulados da validação com conta real.
