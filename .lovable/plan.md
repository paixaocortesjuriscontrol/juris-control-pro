# Planilha Kurier x Coordenação Teste (17, 18 e 21/12/2026)

## Objetivo
Entregar uma planilha Excel, separada por equipe, com as publicações que só o Kurier trouxe e as que só a Coordenação Teste trouxe, para cada equipe decidir se mantém, ajusta ou corta os termos.

## Período
Publicações disponibilizadas em 17, 18 e 21/12/2026. Conferido agora: o Kurier entregou 1.937, 1.248 e 206 publicações nesses dias (última entrega em 23/12/2026 às 07h01, horário de Brasília) e ainda não entregou nada de 22 e 23/12, que ficam de fora.

## O que a planilha terá
1. Aba **Resumo**: por equipe e por termo, quantas publicações o Kurier trouxe, quantas coincidem com o Teste, quantas só o Kurier trouxe e quantas só o Teste trouxe.
2. Uma aba **Só no Kurier** por equipe, com uma linha por publicação: termo, data de disponibilização, tribunal/diário, número do processo, partes, onde o termo aparece (partes, advogados ou só no texto), se o diário é do DJEN ou antigo, e um trecho do texto.
3. Uma aba **Só no Teste** por equipe, com termo, data, tribunal, processo, partes e trecho.
4. Aba **Para conferência manual**: os casos em que o nome está nas partes ou nos advogados e mesmo assim não veio pelo Teste (por exemplo Osmar no TJPR e Heinz no TRT4), que podem indicar falha de captura.
5. Em cada aba de equipe, uma coluna em branco **Decisão da equipe** (manter, ajustar, cortar).

## Passos
1. Identificar a equipe de cada publicação do Kurier pela credencial que a recebeu e, no Teste, pelo termo correspondente; o que não tiver equipe identificada vai para uma aba "Sem equipe" em vez de ser descartado.
2. Repetir a comparação já feita (mesmo identificador do DJEN; depois mesmo processo e mesma data) e listar as que sobram de cada lado.
3. Montar a planilha com cabeçalho fixo, filtros, datas em DD/MM/AAAA e quebra de texto.
4. Conferir se os totais da planilha batem com a comparação apresentada (366 só no Kurier e 129 só no Teste) e avisar qualquer diferença.
5. Entregar o arquivo nos seus Arquivos e anexar na resposta.

## O que não muda
- Nada é alterado no sistema nem no Supabase: só leitura.
- Nenhum termo é ligado, desligado ou ajustado; os 25 termos desligados continuam como estão.
- A indicação "só no texto" continua automática; a planilha deixará isso escrito no Resumo.

## Detalhes técnicos
- Fontes: `kurier_publicacoes_raw` (payload, `login_usado`/`credencial_id`) e `publicacoes_djen` da coordenação `c0bfa925-6322-4fe0-abfe-2be1daa3235c`, com `monitoramentos_djen` para o termo.
- Leitura em consultas por dia para evitar tempo esgotado; montagem com openpyxl; saída em `/mnt/documents`.
