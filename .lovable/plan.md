# Dossiê e Equipe em todos os documentos da Análise DJEN

## O que foi conferido
Nas duas telas (Análise DJEN e Análise DJEN Servidor), os botões de documentos já buscam o dossiê e colocam a linha "Dossiê" quando ele existe: PDF completo, PDF com resumo, PDF resumo sem repetição, Word individual, Docs TST (os 5 documentos) e, na Análise DJEN, as planilhas Excel e o clipping. Hoje nenhum desses documentos mostra a Equipe.

## O que muda
1. Revisar botão por botão nas duas telas e completar o dossiê onde ainda faltar (em especial planilhas e clipping da tela Servidor).
2. Junto com o dossiê, buscar a Equipe do mesmo processo (primeiro na Distribuição TST e, se não houver, nas Pautas TST) e mostrar a linha "Equipe" logo abaixo do "Dossiê" em todos os documentos: PDFs com e sem resumo, Word, Docs TST, Excel (nova coluna "Equipe" ao lado de "Dossiê") e clipping.
3. Quando o processo tiver mais de uma equipe cadastrada, mostrar todas separadas por " / ", igual ao dossiê. Sem equipe encontrada, a linha não aparece (na planilha a célula fica vazia).
4. Atualizar a versão do menu.

Nada é alterado no banco: é só leitura.

## Detalhes técnicos
- `src/lib/dossiesPorProcesso.ts`: nova `buscarDossiesEEquipesPorProcesso` (mesma consulta em lote, selecionando também `equipe` de `dados_benner` e `pautas_tst`), devolvendo `{ dossies, equipes }`; `buscarDossiesPorProcesso` continua existindo como atalho.
- `src/lib/agruparDossies.ts`: `agruparEquipes`/`equipeDeProcesso` com teste (deduplica e junta por " / ").
- `AnaliseDjen.tsx` e `AnaliseDjenServidor.tsx`: em cada handler que hoje usa `dossieDeProcesso`, adicionar `printMeta`/`addRow`/`TextRun`/`ml.splice` de "Equipe"; `clippingPrazosExcel.ts` e as variantes Excel ganham a coluna.
- Verificação: gerar os documentos com uma publicação de processo com dossiê e equipe conhecidos.
