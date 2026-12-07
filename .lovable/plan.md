# Pautas de sessões de julgamento do DEJT (reclamação da Dra. Marcela)

## O que foi confirmado
- As pautas automáticas da tela Pautas TST hoje chegam **só pelo DJEN** (comunica.pje.jus.br). Últimos 10 dias: 69 pautas pelo DJEN (a última em 04/12, 05:30 BRT) e 160 por planilha. Nenhuma veio do DEJT.
- O sistema já tem uma rotina pronta para ler os PDFs do DEJT (caderno Judiciário), mas ela não gravou nenhuma pauta.
- O alerta de fonte do DEJT mostra o caderno do **TST parado na edição de 02/12** (3 dias úteis de atraso). Os TRTs estão em dia (04/12). O arquivo fixo que o sistema lê não acompanha o que aparece na pesquisa do site `dejt.jt.jus.br/dejt/f/n/diariocon`.
- Conclusão: a reclamação procede. As pautas publicadas só no DEJT não estão entrando.

## O que fazer
1. Conferir com 2 ou 3 pautas que a Dra. Marcela citar (número do processo e data) se elas estão só no DEJT.
2. Trocar a leitura do DEJT: buscar as edições do dia pela própria pesquisa do diário (diariocon), em vez do arquivo fixo que ficou parado.
3. Ligar a rotina agendada do DEJT para o TST todo dia útil, logo depois da rodada do DJEN, gravando na mesma tela Pautas TST com origem "DEJT".
4. Evitar duplicidade: se a mesma pauta (processo + data da sessão) já veio pelo DJEN ou por planilha, só completar campos vazios.
5. Recuperar as edições de 03/12 a 07/12 uma única vez, para não perder as pautas desses dias.
6. Mostrar a origem (DJEN, DEJT, planilha) em cada linha e o aviso de fonte atrasada na própria tela.

## Detalhes técnicos
- Função `buscar-dejt-pautas` e `executar-djet-pautas-agendado` já existem; `_shared/dejtTribunais.ts` usa caminho fixo `/cadernos/Diario_J_<ID>.pdf` — passar a resolver a edição pela consulta `diariocon` (via proxy do VPS, que já libera `dejt.jt.jus.br`).
- Gravação em `pautas_tst` com `origem = 'dejt_auto'`; normalização segue o trigger `trg_pautas_tst_padrao` e as regras de cabeçalho da sessão do AGENTS.md.
- Agendar via cron junto do pós-DJEN; registrar execução em `execucoes_agendadas`.
