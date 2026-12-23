# Modo Lista: mostrar as atividades assim que estiverem prontas

## O que foi encontrado

Na tela enviada (23/12/2026, 14:50 BRT) o rodapé já mostra **534 resultado(s)** e **Página 1 de 11**, e os tipos de atividade já aparecem com as contagens. Ou seja, as atividades já tinham chegado, mas as linhas continuavam cobertas pelas barras cinzas.

Isso acontece porque a Lista só troca as barras cinzas pelas linhas quando **todas** as leituras terminam, e não apenas a principal. Conferido no código do Painel:

- **Vencidos de meses anteriores:** depois de carregar o mês, a Lista busca os itens em aberto dos 24 meses anteriores. Enquanto essa segunda busca não termina, as linhas do mês, já prontas, ficam escondidas. Hoje há 1.029 tarefas e 259 audiências em aberto nesse intervalo, em todo o escritório.
- **Mostrar por (Data-base, Cadastro, Todas):** a Lista do dia também espera o mês inteiro terminar (dezembro tem 7.990 tarefas), mesmo já tendo os itens do dia.
- **Filtro de comentários:** quando ligado, a Lista espera o resumo de comentários. Esse caso é necessário e continua igual, para não mostrar resultado errado.

Não foi possível medir daqui quanto tempo cada busca leva na conta do usuário, nem confirmar qual das duas primeiras estava pendente na tela enviada; a correção cobre as duas.

## O que muda

1. **Linhas aparecem na hora:** quando já houver atividades para mostrar, a Lista exibe as linhas imediatamente, em vez das barras cinzas. As barras só aparecem quando ainda não há nada para mostrar.
2. **Aviso discreto de complemento:** enquanto os vencidos anteriores ou o restante do mês ainda chegam, aparece "Buscando…" ao lado do total, e o total é atualizado quando a busca termina.
3. **Proteção do lote:** enquanto a Lista ainda está sendo completada, "Selecionar tudo" e "Concluir em lote" ficam desativados, para que ninguém conclua uma lista incompleta ou que ainda vai mudar de posição.
4. **Filtro de comentários:** continua aguardando o resumo, como hoje.
5. **Versão no menu:** 10.5.88, com a nota nas Novidades.

## O que não muda

- Nenhuma alteração no Supabase.
- Quais atividades entram na Lista, a ordem, os filtros e os totais finais.
- Calendário, Kanban, Equipe e exportações.

## Detalhes técnicos

- `src/pages/PainelControle.tsx`: separar o `externalLoading` atual em dois sinais — "sem dados ainda" (mantém o esqueleto) e "completando" (`vencidosQuery.isLoading`, `reaproveitarMesLista && isLoading`). `resumoComentariosInicialPendente` permanece bloqueante.
- `src/components/lista/ListaAtividadesView.tsx`: nova prop `externalCompletando`; esqueleto apenas quando `externalLoading` e a lista externa está vazia; aviso "Buscando…" no rodapé; seleção geral e ações em lote desativadas enquanto `externalCompletando`.
- Regra isolada em função pura (`src/lib/`) com teste: com itens e leitura complementar pendente → mostra linhas e bloqueia lote; sem itens → esqueleto; filtro de comentários pendente → esqueleto.
- Conferência no navegador com dados simulados, atrasando a busca de vencidos, verificando que as linhas do mês aparecem antes dela terminar.

## Ideia opcional

Se depois disso a busca de vencidos ainda parecer longa, medir essa leitura com a conta de um usuário e avaliar reduzir os 24 meses ou trazer só o necessário para a página exibida.
