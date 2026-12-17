# Estudo: o que o Kurier encontra e o DJEN Termos Servidor não

## O que já medi (semana de 08/12/2026 a 12/12/2026, todas as coordenações)

Comparei as publicações gravadas pelo Kurier com as gravadas pelo DJEN Termos Servidor (inclusive as descartadas), casando pelo número da comunicação no DJEN e, na falta dele, pelo número do processo.

| Medida | Quantidade |
|---|---|
| Publicações únicas do Kurier | 4.688 |
| Também encontradas pelo Servidor | 2.055 (44%) |
| Só no Kurier | 2.633 (56%) |
| Publicações únicas do Servidor | 3.098 |
| Só no Servidor (o Kurier não trouxe) | 1.024 (33%) |

Das 2.633 que só o Kurier trouxe, 2.536 são publicações do próprio DJEN. Ou seja, o conteúdo existe no DJEN; o que falta é o termo, o tribunal ou a forma de busca.

### Onde está a diferença

| Causa | Qtde | Observação |
|---|---|---|
| Nomes que o Kurier busca e não têm termo no DJEN | 1.154 | CONSÓRCIO NACIONAL HONDA (848), SEARA ALIMENTOS (189), HONDA AUTOMÓVEIS (117) |
| SANTANDER no TST | 500 | No DJEN o termo é do tipo Parte; o Kurier pega a palavra em qualquer lugar do texto (ex.: "agravo interposto pelo Banco Santander") |
| GOL LINHAS em TRT1, TRT2 e TRT15 | 339 | Esses três tribunais estão fora dos termos da Coordenação GOL por decisão anterior |
| HEINZ | 266 | 192 são do TRT14 e citam a pessoa "Heinz Roland Jakobi" (homônimo, ruído do Kurier); o termo do DJEN é "HEINZ BRASIL" |
| Nomes de advogados (Osmar, Renata Mouta, Carlos Elias) | 262 | Concentrados em TRT2, TRT1, TRT15 e TJSP; a conferir se esses tribunais estão marcados nos termos |
| Diários fora do DJEN | 97 | DJGO, DJMG, DJBA, DJPR, DJRO, TRF1 e DEJT antigo; o DJEN Termos não alcança por natureza |

### O que ainda não está confirmado

- Se nas 500 do SANTANDER/TST o banco é parte de verdade ou só é citado no texto. O Kurier guarda apenas a primeira parte ("E OUTROS"), e a consulta direta ao DJEN é recusada a partir daqui (acesso de fora do Brasil).
- Se a semana medida representa o padrão; uma semana pode ter um dia atípico.
- O motivo de cada item dos grupos HEINZ (fora do TRT14) e advogados.

## Etapas propostas

1. **Ampliar a medição para 30 dias** (17/11/2026 a 16/12/2026), com a mesma regra de comparação, por coordenação, termo do Kurier e tribunal.
2. **Classificar cada publicação "só Kurier" por causa**: sem termo no DJEN, tribunal não marcado no termo, tipo de busca (Parte x texto), termo de exclusão, homônimo, diário fora do DJEN, ou falha real de captura.
3. **Conferir no DJEN uma amostra de cada causa** (cerca de 30 por grupo), pela VPS do escritório, para separar "o DJEN tinha e o Servidor não pegou" de "só existe por menção no texto".
4. **Entregar o estudo**: uma planilha com as abas Resumo, Por causa, Por termo do Kurier, Por tribunal, Lista completa das só-Kurier (com link e termo que capturou) e Só Servidor; mais um resumo de uma página com a recomendação por termo.
5. **Lista de ajustes sugeridos, sem aplicar nada**: termos a criar (Honda, Seara), tribunais a marcar, termos a mudar de tipo, e o que é ruído do Kurier e deve continuar de fora. Cada item com a quantidade de publicações que passaria a entrar.

Nenhum termo, tribunal ou coordenação é alterado neste estudo. Os ajustes só entram depois da sua escolha, item por item, porque alguns contrariam decisões já tomadas (TRT1/TRT2/TRT15 da GOL, exclusões do Santander).

## Detalhes técnicos

- Fontes: `publicacoes_djen` e `publicacoes_djen_descartadas` (`fonte = 'kurier'` x `fonte = 'servidor'`), `kurier_publicacoes_raw.payload->>'TermoPesquisa'` para o termo do Kurier, `monitoramentos_djen` para os termos ativos.
- Casamento: `id_djen` e, como reserva, dígitos do processo com tolerância de dias; duplicatas do Kurier (mesmo `id_djen` em vários logins) contadas uma vez.
- Consultas por faixas de data sobre `data_disponibilizacao` (a comparação de 12 dias de uma vez estourou o tempo; 5 dias respondeu).
- Etapa 3 usa o proxy já existente da VPS (somente leitura no DJEN), em lotes pequenos, sem gravar em `publicacoes_djen`.
- Somente leitura no banco; a planilha é gerada fora do sistema e entregue como arquivo.

## Ideias opcionais

- Deixar a tela Valida Kurier mostrar a causa de cada diferença, para a conferência virar rotina.
- Relatório semanal automático de "só Kurier" por coordenação, até a diferença zerar.
