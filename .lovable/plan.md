# Nome do substituído nas planilhas de prazos

## A reclamação procede

Na versão 10.5.4 o nome do substituído passou a aparecer somente na lista de Processos e Casos e na busca geral. As planilhas de prazos e atividades continuam lendo apenas o polo ativo do processo, por isso sai o nome do sindicato.

O que conferi no banco (28/12/2026, Brasília):

| Item | Resultado |
|---|---|
| Processos com substituído gravado | 7.147 na Coordenação GOL e 1.467 na Execução GOL - Dra B. Anjos |
| Atividades com data a partir de 01/12 em que o polo ativo é o sindicato e existe pessoa substituída gravada | 63 (44 na Coordenação GOL, 15 na Execução GOL, 2 na GOL Especiais, 2 na Dra. Beatriz Costa) |
| Atividades em que o polo ativo difere do substituído por outro motivo (nome abreviado, por exemplo "S. N. A.") | mais 85 nas duas coordenações GOL |
| Processos com sindicato no polo ativo e sem substituído gravado | 21 na Coordenação GOL, 6 na Execução GOL, 1 na GOL Especiais |

Na maior parte dos processos carregados o polo ativo já é a própria pessoa, então a planilha sai certa. O problema aparece nos casos em que o polo ativo ficou com o sindicato.

## O que será feito

1. Mostrar o substituído junto ao polo ativo, no mesmo formato da lista de Processos e Casos, em todas as planilhas do Painel de Controle: Exportar atividades (Tarefas, Prazos, Defesas, Atas, Audiências), a planilha de audiências e as demais exportações do Painel.
2. Mostrar o mesmo nas telas de onde essas planilhas saem: modo Lista, ficha da atividade no Painel e em Minhas Responsabilidades.
3. Quando o substituído gravado for igual ao polo ativo, ou for o próprio sindicato, nada é acrescentado, para não repetir o nome.
4. Gerar uma planilha dos 28 processos com sindicato no polo ativo e sem substituído gravado, para a equipe informar os nomes que faltam.
5. Publicar como versão 10.5.92, com teste da regra e conferência de uma planilha exportada.

Nenhum dado de processo é alterado.

## Detalhes técnicos

- Novo helper único `poloAtivoComSubstituido(polo, substituido)` em `src/lib`, com teste (igual sem acentos/caixa não duplica; vazio mantém o polo).
- Acrescentar `substituido_nome` às leituras de `processos` em `src/pages/PainelControle.tsx` (três exportações, linhas ~1823, ~1978, ~2217), `src/hooks/usePartesDosProcessos.ts`, `src/components/lista/ListaAtividadesView.tsx` e `src/hooks/useAgendaUnificada.ts` (~1105), aplicando o helper.
- Primeiro passo da execução: confirmar se alguma planilha usa o polo ativo vindo de `get_agenda_pessoal`/`get_agenda_escritorio` em vez da leitura direta de `processos`; só nesse caso entra uma migração acrescentando o substituído ao retorno, sem mudar permissões.
- Audiências com polo ativo próprio (`audiencias_detectadas.polo_ativo`) mantêm o texto delas e recebem o substituído do processo vinculado.

## Ideia opcional

Estender o mesmo acréscimo às planilhas de Acompanhamento Especial e de cadastro em lote.
