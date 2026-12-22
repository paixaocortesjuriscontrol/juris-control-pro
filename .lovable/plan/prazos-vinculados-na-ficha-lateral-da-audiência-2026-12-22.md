# Prazos vinculados na ficha lateral da audiência

## Objetivo
Mostrar os prazos vinculados em posição de destaque no painel lateral direito da audiência indicado na imagem, sem exigir que o advogado percorra todo o formulário.

## Alteração
- Posicionar a seção **Prazos vinculados** logo após o título da audiência, antes dos campos de data e horário.
- Exibir cada prazo com título, situação, data limite e responsáveis/envolvidos, mantendo a abertura da ficha do prazo em painel lateral direito sobreposto.
- Manter **Selecionar prazo existente**, **Criar novo prazo** e **Remover vínculo** nessa seção. Remover vínculo não exclui o prazo.
- Manter o salvamento dos vínculos pelo botão **Salvar** da audiência e indicar essa necessidade junto à seção.
- Mostrar claramente os estados de carregamento, falha e audiência sem prazos vinculados.
- Não repetir a seção no fim do formulário.

## Conferência do estado atual
A ficha mostrada utiliza a edição de audiência em modo incorporado. Esse formulário já inclui a seção de prazos vinculados, mas ela aparece depois de participantes, providências e registros da atividade, longe do título. O mesmo formulário serve outras aberturas de edição da audiência.

## Detalhes técnicos
Reutilizar `PrazosVinculadosAudiencia` no formulário compartilhado `EditarAudienciaDialog`, mantendo sua referência de salvamento e os vínculos existentes. Não criar tabelas, alterar permissões ou modificar datas e situações dos prazos.

## Validação
- Abrir a ficha lateral com dois prazos vinculados e conferir a seção antes dos campos de data.
- Abrir um prazo a partir da seção e confirmar o painel sobreposto à direita.
- Conferir seleção de prazo existente, criação de novo prazo e remoção de vínculo, sem submissão acidental do formulário da audiência.
- Conferir salvamento e atualização da lista, ausência de seção duplicada e estados vazio/carregando/erro.
- Executar os testes existentes de vínculos e verificar os erros de compilação. Se a conta real não estiver disponível, identificar separadamente as conferências com dados simulados.
