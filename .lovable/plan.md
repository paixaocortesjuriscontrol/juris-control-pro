# Docs TST: Distribuição na íntegra e número do dossiê

## O que muda para quem usa
1. **Lista de Distribuição na íntegra**: o documento "Lista de Distribuição" passa a trazer o conteúdo integral de cada publicação (hoje traz só um resumo com os últimos parágrafos). Os demais documentos não mudam nesse ponto (Prazos Gerais continua como está).
2. **Dossiê em todos os documentos**: em cada publicação de todos os documentos gerados (Temas IRR, Pauta, CEJUSC, Lista de Distribuição, Intimações, Prazos Gerais), logo abaixo do número do processo, aparece a linha **"Dossiê: …"** quando o processo existir no sistema com dossiê cadastrado. Sem dossiê encontrado, a linha não aparece.
3. Vale nas duas telas que têm o botão Docs TST: Análise DJEN e Análise DJEN Servidor.

## Onde o dossiê é procurado
- Primeiro na Distribuição TST (dados do Benner), pelo número do processo (comparando só os dígitos).
- Se não achar, nas Pautas TST pelo mesmo número.
- Havendo mais de um dossiê para o mesmo processo, mostra todos separados por " / ".
- Somente leitura; nada é gravado nem alterado no banco.

## Detalhes técnicos
- `src/pages/AnaliseDjen.tsx` e `src/pages/AnaliseDjenServidor.tsx`: em `handleGerarDocsTST`, trocar o modo da Lista de Distribuição de `"resumo"` para `"integral"`.
- Novo helper `src/lib/dossiesPorProcesso.ts`: recebe os números de processo das publicações, normaliza para dígitos, consulta `dados_benner` (`processo`, `dossie`) e, para os faltantes, `pautas_tst` (`processo`, `dossie`) em lotes (`.in` em blocos de ~150 com variantes com e sem máscara CNJ), devolvendo `Map<digitos, string[]>`.
- `buildTSTDocChildren` acrescenta `["Dossiê", ...]` à lista de metadados quando houver.
- Teste pequeno do agrupamento/normalização do helper (dígitos, deduplicação, vários dossiês).
