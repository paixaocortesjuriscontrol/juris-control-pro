# Dia 24/12 vazio no calendário e datas indo para 28/12 (Santander Cível)

## O que a conferência mostrou

Tudo abaixo foi lido no histórico de alterações e no cadastro, em horário de Brasília, em 23/12/2026.

1. A reclamação da Giovanna tem fundamento em um ponto: atividades que estavam em 24/12 foram para 28/12 pela conta dela, em blocos gravados no mesmo segundo.
   - 67 atividades saíram de 24/12 para 28/12 pela conta dela entre 17h57 e 19h05. Entre elas, as que ela mesma havia levado de 22/12 para 24/12 às 15h18 e que foram para 28/12 às 18h56.
   - Ela devolveu 9 dessas para 24/12 às 19h16, uma a uma.
   - No mesmo intervalo, a mesma conta levou de 24/12 outras 51 para 30/12, 20 para 29/12 e 12 para 04/01.
   - Os blocos saem agrupados por tipo e por título (ex.: todos os "ENCERRAMENTO: IMPROCEDÊNCIA" às 18h25m45s), que é exatamente como o Remanejar em lote filtra e grava.
2. Não existe rotina automática que troque datas: nenhuma regra do banco nem agendamento altera a data limite, e toda mudança tem uma pessoa logada.
3. No Remanejar em lote, depois de aplicar, a regra de data escolhida (Nova data ou Adiar/antecipar) continua preenchida, e o período da busca abre com o mês inteiro. Quem marca todos de uma atividade leva junto itens que acabou de colocar em 24/12.
4. Há 198 atividades abertas em 24/12 na Santander Cível, 106 delas colocadas ali pela Giovanna. Porém ela não é responsável nem envolvida em nenhuma delas; os responsáveis são Lays Santos, Raabe Almeida, Giulia Soares, Abel Rabelo e outros.
5. A visão geral do processo mostra primeiro a data fatal; o calendário usa a data limite. Em 24/12 há 12 atividades com data fatal diferente da data limite (10 com fatal em 26/01 e 2 em 31/12).

O que não foi possível confirmar daqui: por que o calendário aparece vazio em 24/12 na sua tela. As atividades existem nesse dia; a explicação provável é a visão pessoal (só mostra onde a pessoa é responsável ou envolvida), mas isso depende dos filtros abertos e precisa ser conferido como primeiro passo.

## Passos

1. Confirmar o calendário em 24/12
   - Conferir, com os mesmos filtros do Painel, o que a busca do calendário devolve para 24/12 na Santander Cível nas duas visões (pessoal e escritório).
   - Se a visão escritório também vier vazia, tratar como defeito do calendário e corrigir antes dos demais passos, com teste que cubra o caso.
   - Se for só a visão pessoal, mostrar no calendário um aviso quando o dia estiver vazio para a pessoa, mas houver atividades da coordenação nesse dia, com atalho para a visão do escritório.

2. Remanejar em lote sem armadilha
   - Limpar as regras de data e de responsável depois de aplicar, voltando tudo para "Manter".
   - Na confirmação, mostrar a conferência de/para agrupada por data (ex.: "24/12 → 28/12: 13 itens"), com a lista dos itens, antes de gravar.
   - Destacar na conferência os itens cuja data foi alterada no mesmo dia pela própria pessoa, para evitar levar junto o que acabou de ser agendado.
   - Ao terminar, oferecer "Desfazer este remanejamento", que devolve as datas anteriores somente dos itens daquele lote que não foram alterados depois.

3. Mesma data nas duas telas
   - Na visão geral do processo, mostrar a data limite como data principal (a mesma do calendário) e a data fatal ao lado quando for diferente, em vez de mostrar só a fatal.

4. Lista para a Giovanna conferir
   - Gerar uma planilha com as atividades que saíram de 24/12 pela conta dela em 23/12 (processo, título, responsáveis, data anterior, data atual, hora da mudança), para ela decidir o que volta.
   - Nenhuma data será alterada por mim; a devolução fica com a coordenação.

5. Conferência e versão
   - Testes das regras novas (limpeza após aplicar, agrupamento de/para, desfazer só do que não mudou depois, data principal na visão do processo).
   - Conferência na tela com dados simulados, nova versão no sistema e aviso de que a equipe só vê depois de publicar.

## Detalhes técnicos

- Arquivos: `src/components/painel/RemanejamentoTarefasSheet.tsx` (estado `regras`, `aplicar`, confirmação), novo helper em `src/lib` para o agrupamento de/para e o desfazer, `src/components/processos/ProcessoItensLateral.tsx` (linha que monta `data_inicio` com `data_fatal` primeiro), `src/pages/PainelControle.tsx` para o aviso de dia vazio.
- O desfazer guarda o lote só na sessão da tela (ids, valores anteriores e `updated_at` gravado); não cria tabela nem altera o Supabase.
- Passo 1 lê `get_agenda_pessoal` e `get_agenda_escritorio` sem modificá-las; mudança no banco só se o defeito estiver nelas, e nesse caso volta para aprovação.
- Sem mudança em permissões, feriados da coordenação ou regras de dia útil.

## Ideias opcionais

- Gravar no histórico uma linha resumida por remanejamento em lote (quem, quantos, de/para), para que casos como este sejam identificados na hora.
