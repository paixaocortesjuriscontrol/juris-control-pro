# Lista do Painel: "Mostrar por" mais rápido

## O que encontrei

A demora da tela enviada (Lista, Coordenação Santander Cível, 21/12/2026, Mostrar por **Todas**, **Sem processo**) vem da forma como essa busca foi montada, não do banco, que estava livre no momento da conferência.

Números conferidos no banco para esse dia:

| Etapa | Quantidade |
|---|---|
| Atividades que a tela realmente precisa mostrar (Santander Cível) | 604 |
| Dessas, sem processo vinculado | 2 |
| Dias da agenda que a busca decide ler | 51 (de 04/12/2026 a 19/04/2027) |
| Dias que pertencem de fato à Santander Cível | 29 |
| Tarefas da Santander Cível lidas nesse intervalo | cerca de 5.000 |

Causas:

1. A etapa que descobre "em que dias essas atividades estão" olha todas as coordenações, não só a escolhida. Vinte e dois dos 51 dias vêm de outras equipes.
2. Dias próximos são unidos em períodos contínuos, então a busca lê quase tudo entre dezembro e abril.
3. Os períodos são lidos um depois do outro, página por página.
4. O botão **Sem processo** só filtra depois que tudo chegou. Para mostrar 2 atividades, a tela lê cerca de 5.000.
5. O mês que já está carregado na tela não é aproveitado; a busca lê esses dias de novo.

Enquanto busca, a faixa ainda mostra "Nenhuma tarefa ou prazo na agenda deste período", o que dá a impressão de lista vazia.

## O que vou mudar

1. **Só a coordenação escolhida.** A descoberta dos dias passa a respeitar a coordenação (ou coordenações) do filtro. No exemplo, cai de 51 para 29 dias.
2. **Sem processo antes da busca.** Com o botão ligado, a descoberta já considera só atividades sem processo. No exemplo, sobra 1 dia e cerca de 450 tarefas lidas em vez de 5.000.
3. **Ler só os dias necessários.** Os dias deixam de ser unidos em períodos longos; só dias vizinhos ficam juntos.
4. **Aproveitar o mês já carregado.** Dias dentro do mês aberto na tela saem do que já está carregado, sem nova busca.
5. **Leitura em paralelo.** Os períodos restantes são lidos três por vez, em vez de um a um.
6. **Aviso correto.** Durante a busca aparece "Buscando…" sem a frase de lista vazia.

O resultado mostrado continua o mesmo: mesmas atividades, mesmas permissões, mesma contagem. As outras opções de **Mostrar por** e o botão **Cadastradas por mim** recebem a mesma melhoria.

## O que não muda

- Nada no Supabase: nenhuma tabela, função ou permissão.
- Data limite (opção padrão) continua como está.
- Calendário, Kanban, Equipe e demais telas.

## Conferência

- Testes da regra: escopo por coordenação, Sem processo na descoberta, dias sem união excessiva, reaproveitamento do mês carregado e resultado igual ao atual.
- Comparar no banco a lista de 21/12/2026 da Santander Cível (604 no total, 2 sem processo) com o que a nova busca devolve.
- Não consigo abrir a tela com login; a medição do tempo real fica para depois da publicação.

## Detalhes técnicos

- `src/lib/buscarListaDiaReferencia.ts`: `diasNaAgenda` recebe `coordenacaoIds` e `semProcesso`; aplica `.in("coordenacao_id", …)` e `.is("processo_id", null)` em tarefas, eventos e audiências, seguindo a mesma definição de `itemSemProcesso` (conferir audiências com número gravado sem vínculo). Recebe também os itens e o intervalo já carregados, para atender dias do mês aberto em memória.
- `src/lib/listaDiaReferencia.ts`: `agruparDiasEmJanelas` passa a unir só dias consecutivos (tolerância 1), mantendo o limite de períodos como proteção; leitura com no máximo 3 períodos simultâneos.
- `src/pages/PainelControle.tsx`: passar coordenações, `listaSemProcesso` e o mês carregado para a busca; incluir `listaSemProcesso` na chave da consulta; ajustar o texto da faixa durante a carga.
- Versão 10.5.74, capítulo no manual, nota em `src/lib/AGENTS.md`.

## Ideia opcional

Se depois da publicação ainda ficar lento em dias com muitas atividades espalhadas, o passo seguinte seria uma busca pronta no banco que devolve direto as atividades do dia por data-base, fatal ou cadastro. Isso exige alteração no Supabase, por isso ficou fora deste plano.
