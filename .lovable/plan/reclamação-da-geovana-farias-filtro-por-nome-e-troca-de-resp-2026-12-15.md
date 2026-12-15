# Reclamação da Geovana Farias: filtro por nome e troca de responsável

## O que foi conferido

### 1. Filtro continua no nome antigo depois de renomear a tarefa — procede

- Processo 6005564-18.2026.4.06.3822 (Santander Cível): a tarefa foi criada em 10/12/2026 como "VERIFICAÇÃO DO VALOR DA CAUSA" e renomeada no mesmo dia, às 17h22 (BRT), para "FLUXO EXTINÇÃO".
- O nome mudou, mas a tarefa continuou ligada ao modelo antigo. O filtro "Atividades na agenda" agrupa pelo modelo, por isso ela aparece dentro de "VERIFICAÇÃO DO VALOR DA CAUSA".
- Existe um modelo ativo chamado "FLUXO EXTINÇÃO" na mesma coordenação, então ela deveria estar nele.
- Causa confirmada na tela de edição: ao salvar uma tarefa já existente, o modelo nunca é atualizado, só o nome.
- Hoje há 130 atividades em aberto com nome diferente do modelo a que estão ligadas (2.462 contando as já encerradas).

### 2. Lista mostra uma pessoa e a ficha mostra outra — procede em parte

- A coluna "Responsáveis e envolvidos" da lista guarda os nomes e não é avisada quando uma atividade é salva. Ela só recarrega quando a lista muda ou a página é recarregada. Por isso a troca demora a aparecer. Causa confirmada no código.
- No exemplo enviado (0813518-69.2026.8.19.0208, "ACOMPANHAMENTO: COMPLEMENTAÇÃO DE GOACT"), o sistema tem gravado somente Abel Rabelo, desde a criação em 01/12/2026. Não há registro de Lays Santos nessa tarefa nem de tentativa de salvar com ela. Ou seja, nesse caso a lista estava certa e a troca para Lays não chegou a ser salva (a imagem mostra a ficha ainda aberta).

## O que será feito

1. Ao salvar a edição de uma tarefa, prazo ou ata com nome alterado:
   - se a pessoa escolheu um modelo na lista de nomes, a atividade passa a ficar ligada a esse modelo;
   - se digitou um nome que é igual a um modelo ativo do mesmo tipo e coordenação, liga a esse modelo;
   - se o nome não corresponde a nenhum modelo, mantém a ligação atual (não perde cor nem agrupamento).
2. No filtro "Atividades na agenda" e na cor da atividade: quando o nome atual for igual a um modelo ativo diferente do que está gravado, vale o modelo do nome atual. Isso corrige na tela as 130 atividades em aberto sem alterar nenhum dado.
3. A coluna de responsáveis e envolvidos passa a recarregar logo após qualquer salvamento, em todas as listas que a usam (Painel de Controle, Minhas Responsabilidades, Kanban, agenda do dia e ficha do processo), inclusive depois de remanejamento e troca de pessoas em lote.
4. Conferir na tela, com uma atividade de teste: renomear e ver o filtro mudar; trocar o responsável e ver a lista mudar sem recarregar a página.

## Fora deste plano

- Nenhuma atividade existente será regravada no banco.
- A tarefa do exemplo 2 continua com Abel Rabelo; se a intenção era passar para Lays Santos, é preciso salvar a troca de novo.

## Detalhes técnicos

- `src/components/delegacao/NovaTarefaDialog.tsx`: no ramo de edição, incluir `modelo_tarefa_id` no `updatePayload` quando `modeloIdRef.current` existir ou quando o título mudou e casar com um modelo ativo (mesma busca de `modeloSemVinculo`). Verificar o mesmo ponto em `PrazoDialog.tsx`.
- `src/lib/modeloTarefa.ts` (`modeloAtualDoRegistro`): se o nome do modelo vinculado for diferente do título normalizado e o catálogo tiver modelo para o título/tipo/coordenação, devolver esse; manter a regra de cor de workflow. Novo caso em `modeloTarefa.test.ts` e `atividadesDaAgenda.test.ts`.
- `src/lib/invalidarItensAgenda.ts`: adicionar `"pessoas-itens"` em `CHAVES_ITENS_AGENDA`; conferir que remanejamento e pessoas em lote chamam `invalidarItensAgenda`.
- Versão 10.5.53; a equipe recebe depois de publicar.
