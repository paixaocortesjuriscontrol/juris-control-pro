# Modo Lista: mostrar primeiro só o dia escolhido

## Resposta à pergunta

Dá, sim, e uma parte já funciona assim: com **Mostrar por: Data limite**, a Lista busca só o dia escolhido enquanto o mês ainda carrega. O mês inteiro continua sendo montado por trás porque os cartões de totais e o calendário dependem dele, mas a Lista não precisaria esperar por isso.

O problema é que esse atalho do dia não vale para todas as situações. Conferido no código do Painel:

- **Mostrar por: Todas, Data-base, Data fatal ou Data do cadastro:** a Lista junta o dia com o mês carregado e espera o mês (dezembro tem 7.990 tarefas), em vez de ler o dia direto.
- **Quando não há um dia único** (período escolhido, Protocolados/Baixados, Só hoje, busca): a Lista espera o mês e ainda os itens em aberto dos 24 meses anteriores (1.029 tarefas e 259 audiências hoje), escondendo as linhas que já chegaram.
- **Tela enviada (23/12/2026, 14:50 BRT):** o rodapé já mostrava 534 resultados e 11 páginas, mas as linhas continuavam cobertas pelas barras cinzas — os dados estavam prontos e a tela esperava uma leitura complementar.

Não foi possível medir daqui o tempo de cada busca na conta do usuário, nem confirmar qual das situações acima estava ativa na tela enviada; a correção cobre todas.

## O que muda

1. **Dia primeiro em qualquer "Mostrar por":** ao abrir a Lista em um dia, a busca lê direto aquele dia (limite, fatal, data-base ou cadastro, conforme a opção) e mostra as linhas assim que chegam, sem esperar o mês.
2. **Mês em segundo plano:** o mês continua carregando por trás para os cartões e o calendário; quando termina, a Lista do dia não pisca nem muda, pois já tem os mesmos itens.
3. **Linhas prontas nunca ficam escondidas:** nos modos sem dia único (período, Protocolados/Baixados, busca), o que já chegou aparece na hora; as barras cinzas só aparecem quando ainda não há nada para mostrar.
4. **Aviso discreto:** enquanto o complemento chega (vencidos anteriores ou resto do período), aparece "Buscando…" ao lado do total.
5. **Proteção do lote:** enquanto a Lista ainda está sendo completada, "Selecionar tudo" e "Concluir em lote" ficam desativados, para ninguém concluir uma lista incompleta.
6. **Filtro de comentários:** continua aguardando o resumo, para não mostrar resultado errado.
7. **Versão no menu:** 10.5.88, com a nota nas Novidades.

## O que não muda

- Nenhuma alteração no Supabase.
- Quais atividades entram na Lista, a ordem, os filtros e os totais finais.
- Calendário, Kanban, Equipe e exportações.

## Detalhes técnicos

- `src/pages/PainelControle.tsx`:
  - `listaRefQuery`: enquanto `totaisCarregando`, chamar `buscarItensDoDiaPorReferencia` com `jaCarregado: null` (lê o dia inteiro direto) e usar só o resultado dela em `itensListaRefBase`; depois de `agendaPronta`, manter o resultado já exibido (sem nova busca para o mesmo dia) ou voltar ao reaproveitamento do mês em trocas de dia seguintes.
  - Separar o `externalLoading` em "sem dados ainda" (esqueleto) e "completando" (`vencidosQuery.isLoading`, mês em andamento). `resumoComentariosInicialPendente` permanece bloqueante.
- `src/components/lista/ListaAtividadesView.tsx`: nova prop `externalCompletando`; esqueleto apenas quando carregando e sem itens; "Buscando…" no rodapé; seleção geral e ações em lote desativadas enquanto completa.
- Regra em função pura em `src/lib/` com testes: itens + complemento pendente → mostra linhas e bloqueia lote; sem itens → esqueleto; filtro de comentários pendente → esqueleto; dia buscado direto enquanto o mês carrega.
- Conferência no navegador com dados simulados, atrasando a leitura do mês e dos vencidos, verificando que as linhas do dia aparecem antes.

## Ideia opcional

Se a busca dos vencidos de 24 meses ainda parecer longa depois disso, medir essa leitura com a conta de um usuário e avaliar reduzir o intervalo.
