# Dossiês trocados nos processos vindos da Análise DJEN (Distribuição TST)

## O que já foi conferido
- 1.545 registros da Distribuição TST vieram da busca automática do DJEN (854 novos, 691 já existiam).
- A busca do DJEN grava **só o número do processo**; ela nunca preenche o dossiê. Nenhum registro tem número de processo no campo Dossiê nem o contrário, ou seja, as colunas não estão invertidas.
- Os dossiês desses registros foram preenchidos depois, em lotes de planilhas de retorno importadas pela Dra. Lienne (16/09, 20/10, 12/11 e 04/12/2026, cerca de 680 preenchimentos).
- Há **88 dossiês repetidos em processos diferentes** envolvendo registros do DJEN (ex.: 07.02.033.0000174798/02 em 1000640-15.2021.5.02.0019 e 1000418-98.2021.5.02.0002). Esses são os fortes candidatos a "dossiê do processo errado".
- Parte das repetições é só o mesmo processo gravado em formato quebrado (ex.: 1.4582E+15), sem troca real.

Ainda não está confirmado em que passo o par processo/dossiê se perdeu: na planilha enviada ao centralizador, na planilha de retorno ou na importação.

## Passos
1. Gerar planilha de conferência (datas em dd/mm/aaaa) com os registros do DJEN cujo dossiê aparece em outro processo, mostrando os dois processos, o lote/data em que o dossiê entrou e o arquivo importado.
2. Cruzar com o relatório que a Dra. Lienne vai enviar e com as planilhas de retorno, para achar o passo que trocou os pares.
3. Corrigir a causa no passo identificado (exportação ou importação), passando a recusar dossiê que já pertence a outro processo, com aviso na tela.
4. Corrigir os dossiês trocados com backup, só nos casos confirmados, sem mexer nos ajustes manuais que ela já fez.

## Detalhes técnicos
- Origem: `gerar_distribuicoes_tst_auto` insere `dados_benner(processo)` sem dossiê.
- Preenchimentos auditados em `auditoria_distribuicao_tst` (campo dossie, de null para valor, usuária Lienne); lotes em `auditoria_lotes_admin_tst`.
- Validação nova: antes de gravar dossiê, checar se ele existe em outro `processo` (por dígitos) e listar como rejeição.
