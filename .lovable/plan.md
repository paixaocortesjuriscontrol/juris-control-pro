# Desfazer a última conclusão em lote

## O que conferi

- Hoje (21/12/2026) a Jéssica Alves fez duas conclusões em lote: 4 atas às 14h10 e 50 atividades às 14h22 (29 tarefas e 21 prazos). O registro mostra 54 atividades, não 61.
- Dessas, 9 já voltaram para pendente (reabertas por ela), 44 continuam concluídas e 1 está baixada.
- A tela não tem como desfazer um lote: cada atividade precisa ser reaberta uma a uma.
- A conclusão em lote grava só a situação "cumprido" e a data de cumprimento; a situação anterior não fica guardada em lugar nenhum que a tela consiga usar depois.

## O que muda

1. **Botão "Desfazer último lote"** na Lista do Painel, ao lado de "Concluir em lote". Ele aparece depois que a pessoa conclui um lote e mostra quantas atividades e a que horas (ex.: "Desfazer último lote (50 · 14h22)").
2. **Atalho no aviso**: a mensagem de "N atividades concluídas" passa a ter o botão **Desfazer**, para quem percebe o engano na hora.
3. **Confirmação antes de desfazer**: abre um painel lateral direito sobreposto com a lista das atividades que vão voltar e a situação para a qual cada uma volta (pendente, em andamento etc.).
4. **Volta exatamente ao que era**: cada atividade retorna à situação que tinha antes do lote, e a data de cumprimento é apagada. Ocorrências de atividades repetidas voltam a seguir a série.
5. **Não passa por cima de trabalho posterior**: se depois do lote alguém mexeu numa atividade (reabriu, baixou, protocolou), ela fica como está e o aviso final diz quantas ficaram de fora.
6. **Vale para o último lote de cada pessoa**, no mesmo navegador, por até 24 horas, inclusive depois de recarregar a página. Um lote novo substitui o anterior. Desfeito uma vez, o botão some.
7. **Mesma regra** em Minha Agenda e na Central de Delegação, que usam a mesma conclusão em lote.
8. **Tudo em painel lateral direito sobreposto**: a conferência do "Concluir em lote" (hoje uma janela no centro) e a do "Desfazer último lote" passam a abrir à direita, por cima da Lista, com cabeçalho e botões fixos e a relação de atividades rolando no meio. Na Central de Delegação, as "Ações em lote" também passam a abrir nesse painel.
9. Versão do menu, manual e histórico atualizados.

## O que não muda

- Nenhuma alteração no banco (sem tabela, regra ou permissão nova).
- As permissões continuam as mesmas: só desfaz quem podia concluir aquelas atividades.
- Os avisos de alteração continuam sendo registrados quando a situação volta.
- O lote das 14h22 de hoje não é devolvido por este plano: ele foi feito antes de o botão existir, então o botão não o alcança, e você já escolheu não devolver esses dados.

## Ideia opcional

- Eu devolver agora as 44 atividades que continuam concluídas do lote das 14h22 para a situação anterior, com cópia de segurança datada, para a Jéssica não precisar reabrir uma a uma. Só faço se você pedir.

## Detalhes técnicos

- `concluirItensEmLote` lê `status` e `data_cumprimento`/`concluido_em` dos itens antes de gravar e devolve um registro do lote (ids, tipo, valores anteriores, carimbo de hora usado).
- Novo `src/lib/desfazerConclusaoLote.ts`: guarda o registro em `localStorage` por usuário (expira em 24 h) e restaura com `update ... where id = X and status = 'cumprido' and data_cumprimento = <carimbo do lote>` (eventos e audiências por `concluido_em`), usando o mesmo recuo item a item de `gravarComRecuo`; ocorrências via `removerBaixaOcorrencia` ou regravação da baixa anterior.
- Tela: `ListaAtividadesView.tsx` e `AcoesEmLoteDialog.tsx` (botão, ação no aviso, confirmação em `Sheet side="right"` no lugar do `AlertDialog`/`Dialog`) e `invalidarItensAgenda` após desfazer.
- Testes: restauração da situação anterior, item alterado depois do lote fica de fora, registro expirado ou de outro usuário não aparece.
