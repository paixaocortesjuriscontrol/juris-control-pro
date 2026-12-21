# Concluir em lote: um item sem permissão não pode derrubar o lote inteiro

## O que encontrei

A reclamação procede em parte: a regra de permissão está certa, mas a forma como o lote trata o bloqueio está errada.

- A mensagem da tela ("Somente o responsável pode alterar a situação deste item") vem da trava do banco que impede mudar a situação de atividade de outra pessoa sem liberação do coordenador.
- Na **Coordenação Dra. Beatriz Costa** a Jéssica está liberada (aparece pelo nome e pelo cargo Assistente Coordenador em "Alterar itens de terceiros"). Conferi os 38 prazos e tarefas dessa coordenação com vencimento em 21/12/2026: nenhum é bloqueado para ela.
- Ela também é membro da **GOL Especiais - Sindicatos e MPT**, como "assistente", e essa coordenação não tem nenhuma liberação configurada. Lá ela só conclui o que é dela. Em 21/12/2026 existem 2 prazos dessa coordenação que ela não pode alterar (e 4 na semana de 14 a 23/12/2026).
- Com "Todas as coordenações" selecionado, esses itens aparecem na mesma Lista. Hoje o lote é gravado de uma vez só: basta um item sem permissão para o banco recusar todos, inclusive os da Beatriz Costa que ela pode concluir. A mensagem também não diz qual item travou.

Não consegui confirmar quais linhas ela marcou na hora do erro; o sistema não registra a tentativa recusada. A explicação acima é a única combinação que encontrei em que a conta dela recebe essa mensagem.

Encontrei ainda uma diferença no mesmo comando: atividades repetidas (uma ocorrência de uma série) são baixadas em lote sem passar por essa conferência de permissão, enquanto a baixa individual confere.

## O que vai mudar

1. **Lote conclui o que pode e avisa o resto.** As atividades em que a pessoa tem permissão são concluídas normalmente. As demais ficam como estavam.
2. **Aviso claro no fim.** Exemplo: "31 atividades concluídas. 2 não foram concluídas porque você não tem permissão nelas", com o título e a coordenação de cada uma, e a orientação de pedir a liberação ao coordenador em Coordenações > "Quem pode mudar cada situação". Some a mensagem técnica atual.
3. **As recusadas continuam marcadas** na Lista, para a pessoa ver quais foram.
4. **Ocorrências de séries repetidas** passam pela mesma conferência de permissão da baixa individual.
5. Vale nos três lugares que usam o comando: Lista do Painel, Minha Agenda e Central de Delegação.

## O que não muda

- Nenhuma alteração no banco nem na regra de quem pode concluir o quê.
- A Jéssica continua sem poder concluir atividades de terceiros na GOL Especiais. Se ela deve poder, o coordenador de lá libera em Coordenações > "Alterar itens de terceiros"; não depende de mudança no sistema.
- Tarefas, prazos e datas existentes não são tocados.

## Detalhes técnicos

- `src/lib/concluirItensEmLote.ts`: passa a devolver `{ concluidos, semPermissao: [{ id }], }`. Mantém a gravação única como caminho rápido; se o banco responder com o bloqueio (código 42501 / texto "Somente o responsável"), refaz item a item em pequenos grupos, separando os recusados. Outros erros continuam interrompendo com a mensagem original.
- Ocorrências: antes de `salvarBaixaOcorrencia` com origem tarefa, chamar `pode_alterar_situacao_item` (mesma chamada de `BaixaOcorrenciaBar.tsx`); recusadas entram em `semPermissao`.
- `ListaAtividadesView.tsx` e `AcoesEmLoteDialog.tsx`: usar o novo retorno, montar o aviso com título e coordenação a partir das linhas já carregadas, manter seleção só das recusadas, reaproveitar o texto de `MSG_SOMENTE_RESPONSAVEL`.
- Teste novo `concluirItensEmLote.test.ts` (separação de permitidos e recusados, ocorrência recusada, erro diferente continua sendo erro) e conferência da contagem do aviso.
- Versão 10.5.69, histórico de versões e capítulo no manual.

## Ideia opcional

Hoje é possível marcar e "concluir" de novo uma atividade que já está cumprida, protocolada ou baixada, o que troca a situação e a data de conclusão registradas. Posso fazer o lote pular as que já estão encerradas, se você quiser.
