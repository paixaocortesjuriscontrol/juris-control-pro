# Marcação automática de defesa pelo título

## Objetivo
Ao digitar a palavra **defesa** no título do prazo, mudar **É uma defesa?** automaticamente para **Sim**, inclusive ao criar o prazo pela audiência.

## Comportamento
- Reconhecer a palavra inteira, sem diferenciar maiúsculas e minúsculas: “APRESENTAR DEFESA”, “Defesa prévia” e “Prazo para defesa” marcam Sim.
- Não marcar por trechos de outras palavras, como “defesas” ou “defesante”.
- Manter a opção imediatamente abaixo do título e permitir mudar manualmente para Sim ou Não.
- Retirar a palavra do título não desmarca automaticamente: a pessoa pode escolher Não.
- Só aplicar durante a alteração do título; abrir um prazo antigo não altera a marcação salva.
- Não alterar datas, pessoas, lembretes ou vínculos com audiências. A aba Defesas continua mostrando os prazos marcados após salvar.

## Detalhes técnicos
O campo de título em `PrazoDialog` atualmente só atualiza o texto. Acrescentar uma função de reconhecimento em `prazoDefesa.ts` e aplicá-la à edição do título, preservando o carregamento dos registros e o salvamento atual de `eh_defesa`. Não é necessária alteração no banco.

## Conferência
- Testar a palavra no início, meio e fim, com maiúsculas, minúsculas e pontuação.
- Testar títulos sem a palavra e palavras maiores que a contêm.
- Conferir no navegador a mudança de Não para Sim ao digitar, a escolha manual posterior e a preservação do valor ao abrir um registro antigo.
- Conferir o formulário de prazo usado pela audiência e a permanência dos testes atuais de Defesas.
