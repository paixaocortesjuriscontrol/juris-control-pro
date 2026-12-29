# Ligar os 25 termos restantes na Coordenação Teste

## Resposta curta

Sim, melhora, e é necessário para a decisão final. Hoje a tela só consegue dar veredito para 14 dos 39 termos do Kurier; os outros 25 aparecem como "Sem base". Sem ligá-los, nunca haverá certeza de que podem sair do Kurier.

O ganho em volume é pequeno, o ganho em cobertura da decisão é grande:

- Os 14 termos ligados já respondem por cerca de 96% do que o Kurier entregou nos últimos 30 dias (aprox. 42.000 registros).
- Os 25 desligados somam cerca de 1.700 registros no mesmo período (aprox. 4%). Os maiores: União Química (450), Citibank (308), G.L.A.S (213), Protege (172), Anovis (98), Adobe (78), Crefisa (61), Caddell (56), Jomaga (50).
- Vários são raros (Belana, Citigroup, Laboratil, La Lubina: de 1 a 7 registros em 30 dias). Para esses, 10 dias úteis sem perda provam pouco; a tela precisa mostrar isso.

## O que será feito

1. Cópia de segurança dos 39 termos da Coordenação Teste, como estão agora.
2. Ligar os 25 termos desligados, somente na Coordenação Teste, na modalidade Geral (a mesma dos 14 já ligados, que fechou 80% das diferenças). Termos, variações e tribunais de cada um ficam como estão. Nenhuma coordenação real é alterada.
3. Repetir as buscas de 17/12 a 29/12 somente para esses 25 termos, na Teste, para que eles já entrem na comparação com histórico em vez de começar do zero.
4. Atualizar a comparação do período e conferir, termo a termo, que os 25 saíram de "Sem base".
5. Na tela, marcar os termos com pouco movimento: o veredito "Pode sair" só aparece quando houver, além dos 10 dias úteis sem perda, um mínimo de publicações do Kurier conferidas no período (proposta inicial: 20, ajustável na tela). Abaixo disso o termo fica como "Pouco movimento — aguardar".
6. Entregar um resumo com o resultado dos 25 termos após as buscas.

## Pontos de atenção

- Carga das buscas: os 14 termos ligados somam cerca de 315 combinações de termo e tribunal; os 25 acrescentam aproximadamente outro tanto (vários cobrem 34 a 59 tribunais). Como a Geral faz três consultas por combinação, a busca diária da Teste deve ficar perto do dobro do tempo atual (hoje, 24 minutos em média).
- Mais consultas aumentam a chance dos bloqueios (403) que já ocorrem em alguns TRTs. As falhas continuam registradas e reprocessadas; vou medir na primeira rodada e informar.
- A Teste continua sem avisos, sem atividades e só com o administrador como membro; ligar os termos não gera notificação para as equipes.
- Diários fora do DJEN continuam dependendo do Kurier, com ou sem esses termos.

## Detalhes técnicos

- `monitoramentos_djen`: `ativo = true`, `tipo = 'geral'` nos 25 registros da coordenação `c0bfa925-…` com `ativo = false` e não arquivados; backup em `/mnt/documents/.lovable/`.
- Reprocessamento: execuções `djen_paralela_servidor` com `coordenacaoId` da Teste, `monitoramentoIds` dos 25 e `resetCheckpoint`, uma por dia útil de 17/12 a 29/12, enfileiradas em sequência.
- `comparacao_kurier_teste_config`: nova coluna `minimo_publicacoes` (padrão 20); `vereditoTermo` em `src/lib/comparacaoKurierTeste.ts` ganha o estado de pouco movimento, com teste; campo ajustável na tela e na planilha.
- Memória `features/monitoring/teste-djen-servidor-kurier.md` atualizada: os 39 termos ligados em Geral a partir de 29/12/2026.
- Versão 10.5.95 e capítulo do manual.
