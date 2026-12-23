# Melhoria da comparação Kurier × Coordenação Teste DJEN

## Base confirmada
A planilha enviada compara 17, 18 e 21/12/2026 e já contém o resumo por termo e por equipe, as publicações exclusivas de cada lado, as abas por equipe e 39 candidatos à conferência manual. O original será preservado; a melhoria será entregue como `comparacao_kurier_x_teste_17-18-21_12_2026_v2.xlsx`.

Totais atuais: 3.284 publicações no Kurier, 2.918 correspondências no Teste (2.681 pelo identificador e 237 por processo/data), 366 somente no Kurier, 3.170 no Teste e 129 somente no Teste.

## 1. Resumo executivo com percentuais
Ampliar a aba **Resumo** mantendo os números atuais e acrescentando fórmulas, com uma casa decimal e tratamento de divisão por zero:

- **Cobertura do Teste sobre o Kurier** = correspondências ÷ total do Kurier. Resultado geral da amostra: **88,9%**.
- **Somente Kurier sobre o Kurier** = somente Kurier ÷ total do Kurier. Resultado geral: **11,1%**.
- **Somente Teste sobre o Teste** = somente Teste ÷ total do Teste. Resultado geral: **4,1%**.
- **Divergência sobre o universo comparado** = (somente Kurier + somente Teste) ÷ (correspondências + somente Kurier + somente Teste). Resultado geral: **14,5%**.
- **Participação de cada termo nas diferenças** = diferenças do termo ÷ total de diferenças, separando Kurier e Teste.

Repetir os indicadores por termo e, na seção por equipe, calcular os percentuais sem somar equipes para obter o total geral, pois uma publicação pode aparecer em mais de uma equipe. Usar formatação condicional para destacar maior divergência sem transformar toda diferença em erro.

## 2. Análise das causas
Criar a aba **Causas das diferenças**, alimentada pelas linhas detalhadas:

| Grupo | Quantidade | Percentual de “Só no Kurier” | Leitura |
|---|---:|---:|---|
| Termo só no texto | 292 | 79,8% | Pode ser diferença de critério, não perda de publicação relevante |
| Termo nos advogados | 33 | 9,0% | Prioridade para conferência manual |
| Termo não localizado pela classificação automática | 29 | 7,9% | Revisar variação do termo e amostra original |
| Termo nas partes | 12 | 3,3% | Prioridade para conferência manual |
| Diário antigo, fora do DJEN | 10 | 2,7% do total de 366 | Não tratar como falha de captura do DJEN |

Incluir recortes por termo e tribunal, destacando que Santander representa **59,8%** das 366 diferenças exclusivas do Kurier. Manter o aviso de que a classificação por partes/advogados/texto é automática e exige amostragem humana.

## 3. Recomendações objetivas
Criar a aba **O que fazer**, com recomendação, evidência, prioridade, responsável e situação:

1. **Alta — conferir primeiro os 39 casos com termo em partes ou advogados.** Eles representam 10,7% das publicações só no Kurier e são os candidatos mais fortes a falha real de captura ou homônimo. Registrar decisão individual: falha confirmada, homônimo, duplicidade ou captura correta.
2. **Alta — separar Santander/TST em análise própria.** Revisar uma amostra dos 219 casos antes de alterar o termo; não ligar busca ampla para todo o texto sem avaliar volume e ruído.
3. **Média — decidir o critério para ocorrências só no texto.** Para os 292 casos, a equipe deve escolher por termo se quer correspondência estrita em partes/advogados ou busca ampla; a planilha apresentará essa opção como decisão de negócio, não como defeito automático do Teste.
4. **Média — revisar os 129 itens só no Teste.** Conferir defasagem de disponibilização, duplicidades e correspondência por processo/data; esses itens não indicam perda no Teste.
5. **Média — vincular o login Honda a uma equipe.** Os itens “Sem equipe” precisam de responsável antes da decisão por coordenação; não alterar o vínculo automaticamente pela planilha.
6. **Baixa — excluir os diários antigos da taxa de falha do DJEN.** Manter esses dez registros visíveis, mas em categoria própria, para não distorcer a avaliação do motor.
7. **Acompanhamento — repetir a comparação após os ajustes.** Medir novamente os mesmos indicadores em outro período e comparar a evolução, sem ligar os 25 termos ainda desativados.

## 4. Recomendação em cada linha
Acrescentar às abas gerais e por equipe uma coluna **Sugestão preliminar**, sem mudar os dados originais:

- Partes/Advogados → “Conferir manualmente antes de ajustar o termo”.
- Só no texto → “Validar amostra e decidir se a busca deve ser ampla ou estrita”.
- Não localizado → “Revisar grafia, variações e texto original”.
- Fora do DJEN → “Não contar como falha do DJEN; avaliar fonte legada”.
- Só no Teste → “Conferir data, duplicidade e ausência de correspondência no Kurier”.

Manter **Decisão da equipe** em branco e adicionar listas de opções, observações e responsável. As sugestões serão identificadas como preliminares, nunca como conclusão automática.

## 5. Apresentação e verificação
- Preservar o estilo e todas as abas existentes; criar uma navegação curta no resumo e gráficos simples para cobertura e causas.
- Usar fórmulas para todos os percentuais e totais novos, de modo que a planilha possa ser recalculada.
- Recalcular no LibreOffice, verificar ausência de erros de fórmula e conferir se os totais continuam 366, 129, 39 e os demais valores originais.
- Conferir visualmente as abas novas e o Resumo, inclusive largura das colunas, percentuais, textos e gráficos, antes de anexar a versão v2 em Files.
- Não alterar o aplicativo, o Supabase, os termos ativos ou os vínculos das coordenações.
