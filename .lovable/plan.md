# Marcação de defesa logo abaixo do título

## Objetivo
Deixar a opção **É uma defesa? Sim/Não** imediatamente abaixo de **Título do prazo**, inclusive no painel lateral direito aberto por **Criar novo prazo** dentro da audiência.

## Alteração
- Mover o controle existente, atualmente acima do título, para logo abaixo do campo de título.
- Manter a opção em criação e edição de prazos, sem criar um formulário separado.
- Preservar o painel lateral direito e o restante da disposição dos campos.
- Manter **Não** como valor inicial de novos prazos e a marcação salva ao editar.
- Marcar **Sim** continua incluindo o prazo na aba **Defesas**; o título sozinho não classifica o prazo.

## O que não muda
Não alterar datas, responsáveis, situação, lembretes, modelos, vínculos com audiências nem registros existentes. Não modificar o banco de dados.

## Conferência
- Abrir uma audiência e usar **Criar novo prazo**: conferir a opção imediatamente abaixo do título.
- Conferir a mesma posição na criação direta e edição do prazo.
- Verificar que um prazo novo começa em **Não** e um prazo marcado reabre em **Sim**.
- Reexecutar os testes existentes de marcação de defesa e verificar a compilação. Se o acesso real não estiver disponível, identificar as verificações realizadas com dados simulados.

## Detalhes técnicos
O caminho de criação pela audiência em `PrazosVinculadosAudiencia` reutiliza `PrazoDialog`. A alteração fica somente na posição do controle existente em `src/components/prazos/PrazoDialog.tsx`, preservando estado, condições de bloqueio e salvamento.
