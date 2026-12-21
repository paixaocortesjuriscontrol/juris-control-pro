# Concluir em lote mais seguro e busca por número que acha atividade sem processo

Nenhuma atividade será devolvida por mim: a Jéssica reabre o que precisar pela tela, como você escolheu.

## O que encontrei (21/12/2026, horário de Brasília)

- Às 14h10 a Jéssica concluiu 4 atas de uma vez e já reabriu 3. Falta a ata "JUNTADA: CARTA DE PREPOSIÇÃO E SUSBTABELECIMENTO - 0011783-34.2026.5.03.0142", ainda cumprida.
- Às 14h22 foram concluídas 50 atividades da Coordenação Dra. Beatriz Costa no mesmo segundo (43 pendentes, 6 baixadas, 1 protocolada).
- "Concluir em lote" grava direto, sem confirmação. Marcar todos pega a página inteira de 50 linhas. A marcação não é limpa quando a Lista troca de dia, busca ou aba. O lote também troca a situação do que já estava baixado ou protocolado.
- A ata do 0011783 não aparece para reabrir porque não está ligada a um processo cadastrado: ao digitar o número completo, a Lista procura só atividades ligadas a um processo com esse número. O atalho de títulos acima vem de outra leitura e por isso mostra "(1)" com a lista vazia.
- O erro "Somente o responsável pode alterar a situação deste item" vem de itens da GOL Especiais - Sindicatos e MPT, onde a Jéssica é "assistente" sem liberação. Um único item assim faz o banco recusar o lote inteiro.

- **Protocolados/Baixados mostrando pendentes:** o atalho só marca o filtro de situação "Protocolado" e "Baixado". Se depois a pessoa abre **Filtros** e clica em "Limpar filtros" (ou desmarca as situações e filtra), o filtro de situação some, mas o botão e a faixa "Protocolados/Baixados" continuam ligados. A Lista passa a mostrar tudo da coordenação, inclusive pendentes. É o estado da tela enviada: 3.010 itens e o botão Filtros sem nenhum filtro ativo, enquanto a Coordenação Dra. Beatriz Costa tem só 38 baixadas e 15 protocoladas. Não consigo confirmar qual clique ela deu, mas esse caminho reproduz exatamente a tela, e explica como pendentes entraram no lote das 14h22.

## O que vai mudar

1. **Confirmação antes de concluir em lote.** Abre uma janela dizendo quantas atividades serão concluídas, com a lista (título, processo, responsável, data limite e situação atual), para a pessoa conferir e confirmar ou cancelar.
2. **Marcação limpa quando a Lista muda.** Ao trocar de dia, busca, aba, filtro ou página, as marcações são apagadas. Só entra no lote o que está visível e marcado naquele momento.
3. **Lote só mexe no que está em aberto.** Atividades já cumpridas, baixadas, protocoladas ou canceladas ficam de fora e a janela avisa quantas foram ignoradas.
4. **Item sem permissão não derruba o lote.** As atividades permitidas são concluídas; as recusadas ficam como estavam e aparecem no aviso final, com título e coordenação e a orientação de pedir liberação ao coordenador em Coordenações. Ocorrências de séries repetidas passam pela mesma conferência da baixa individual.
5. **Busca por número completo acha atividade sem processo.** Além das atividades ligadas ao processo, a Lista passa a trazer as que têm o número no título, na descrição ou nas observações. Assim a ata do 0011783 aparece e pode ser reaberta.
6. **Protocolados/Baixados sempre mostra só protocolados e baixados.** Com o atalho ligado, a Lista aplica essa situação por conta própria, sem depender do filtro que pode ser apagado. "Limpar filtros" dentro de Filtros também desliga o atalho, igual ao botão de fora. A contagem da faixa passa a bater com as linhas.
7. Os itens 1, 3 e 4 valem também em Minha Agenda e na Central de Delegação, que usam o mesmo comando.

## O que não muda

- Nenhum dado é alterado e nada muda no banco nem nas permissões.
- A Jéssica continua sem poder concluir atividades de terceiros na GOL Especiais; se deve poder, o coordenador de lá libera em Coordenações > "Alterar itens de terceiros".
- Conclusão individual, Calendário, Kanban e Equipe ficam como estão.

## Detalhes técnicos

- `src/lib/concluirItensEmLote.ts`: recebe a situação atual de cada item, descarta os encerrados (`isItemTratado`/cancelado) e devolve `{ concluidos, ignorados, semPermissao }`. Mantém a gravação única; se o banco responder 42501 / "Somente o responsável", refaz item a item em pequenos grupos e separa os recusados. Outros erros continuam interrompendo. Ocorrências de tarefa chamam `pode_alterar_situacao_item` antes de `salvarBaixaOcorrencia`, como `BaixaOcorrenciaBar.tsx`.
- `ListaAtividadesView.tsx`: `AlertDialog` de confirmação com a lista; limpar `selected` quando mudam `page` e a identidade de `externalItems` (chave dos IDs), além dos filtros internos; após o lote, manter marcadas só as recusadas. `AcoesEmLoteDialog.tsx`: mesma confirmação e mesmo aviso.
- `PainelControle.tsx`, busca com 15 dígitos ou mais: manter `processoIds` e somar uma segunda leitura de atividades cujo texto contém o número (formatado e só dígitos), unidas por ID e conferidas por `itemCasaNumeroBusca`; sem listas longas de IDs na URL, respeitando coordenação e permissões.
- Protocolados/Baixados: `passaFiltrosPainel` e as leituras que hoje olham `painelFiltros.situacoes` usam uma lista efetiva (`modoProtocoladosBaixados ? ["protocolado","baixado"] : painelFiltros.situacoes`), extraída em uma função pequena testável; um efeito desliga o modo quando `situacoes` deixa de ser exatamente as duas, cobrindo o "Limpar filtros" de `PainelFiltros.tsx`.
- Testes: situação efetiva com o atalho ligado e filtro vazio; separação de permitidos, ignorados e recusados; erro diferente continua erro; ocorrência recusada; busca por número trazendo item sem processo. Conferência na tela pública do que for possível sem login.
- Versão 10.5.69, histórico de versões e capítulo no manual.
