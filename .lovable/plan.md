# Tirar a Busca Geral da Coordenação Teste

## O que foi confirmado

- Os 39 termos da Coordenação Teste estão ativos e todos no tipo geral.
- O backup de 23/12 e o de 29/12 guardam o tipo original de cada um: 33 eram de parte e 6 de advogado (Osmar, Carlos Elias, Beatriz Costa, Renata Mouta e mais dois).
- Fora da Teste existem 11 termos no tipo geral, em quatro coordenações (lista abaixo).

## O que será feito

1. Guardar um backup dos 39 termos da Teste como estão agora.
2. Devolver cada termo da Teste ao tipo original (parte ou advogado), conforme o backup. Termos, variações e tribunais não mudam, e os 39 continuam ligados.
3. Conferir que nenhuma outra coordenação foi alterada e que a Teste não tem mais nenhum termo geral.
4. Não criar nenhuma busca de dia passado. A mudança vale a partir da próxima busca agendada.
5. Atualizar a anotação da Coordenação Teste e o registro de tarefas.

Não precisa atualizar a Hostinger nem publicar nada.

## Resultado esperado

- A Teste cai de cerca de 10.500 para cerca de 3.500 consultas por busca (uma consulta por nome e tribunal, em vez de três).
- A comparação com o Kurier continua diária, mas volta a não achar publicações em que o nome aparece só no texto ou só na lista de advogados de um termo de parte.
- Se a busca das 10:00 ainda ficar longa com os 39 termos ligados, o passo seguinte é desligar os 25 ligados em 29/12; isso não está neste plano.

## Termos que continuam no tipo geral

| Coordenação | Termo | Variações | Tribunais |
|---|---|---|---|
| Dra. Isabela Ribeiro | PROTEGE S/A PROTECAO E TRANSPORTE DE VALORES | 5 | 24 |
| Dra. Isabela Ribeiro | PROTEGE SERVICOS ESPECIAIS | 4 | 24 |
| Dra. Isabela Ribeiro | SEG SERVICOS ESPECIAIS | 3 | 24 |
| Dra. Isabela Ribeiro | PROAIR | 2 | 24 |
| Dra. Isabela Ribeiro | MARCELO BAPTISTA DE OLIVEIRA | 0 | 24 |
| Heinz e BrSpices | HEINZ BRASIL | 0 | 25 |
| Heinz e BrSpices | BR Spices | 0 | 25 |
| Heinz e BrSpices | Companhia Hemmer Indústria e Comércio | 0 | 25 |
| Dr. Carlos Elias | PROTEGE | 2 | 4 |
| Dra. Janaina Catunda | HOSPITAL SANTA LUCIA | 0 | 3 |
| Dra. Janaina Catunda | REDE D'OR SAO LUIZ | 1 | 1 |

Juntos somam cerca de 550 combinações de nome e tribunal, ou 1.650 consultas por busca. A Dra. Isabela responde por 456 delas.

## Como melhorar esses termos (para você decidir depois, nada disso é feito agora)

- **Dra. Isabela, tribunais:** limitar cada termo aos TRTs onde o cliente tem processo na planilha migrada, em vez dos 24. É a maior redução possível.
- **Dra. Isabela, variações:** retirar variações que só repetem o nome principal com pontuação diferente, mantendo as que mudam o nome de verdade (por exemplo PROSESP).
- **Protege duplicada:** o Dr. Carlos Elias já busca PROTEGE em 4 tribunais; conferir se a Dra. Isabela precisa repetir esses mesmos tribunais.
- **Heinz e BrSpices:** três empresas em 25 tribunais cada. Se elas só interessam como parte do processo, passar para o tipo parte reduz a um terço.
- **Dra. Janaina:** só 5 combinações; não vale mexer.

## Detalhes técnicos

- Backup em `/mnt/documents/.lovable/backup-teste-volta-tipos-20261230/`.
- UPDATE em `monitoramentos_djen` restrito a `coordenacao_id = c0bfa925-6322-4fe0-abfe-2be1daa3235c`, definindo `tipo` por `id` a partir de `backup-teste-39-termos-20261229/termos-antes.json` (23 parte e 2 advogado) e de `backup-teste-geral-20261223/termos-antes.txt` (os 14 alterados em 23/12); `ativo` e os demais campos ficam como estão.
- Conferência por hash dos termos das outras coordenações antes e depois, como em 23/12.
- Memória `features/monitoring/teste-djen-servidor-kurier.md` recebe a decisão de 30/12.
