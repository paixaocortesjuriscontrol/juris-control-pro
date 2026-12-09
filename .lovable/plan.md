# Separar as pautas entre as duas equipes

## Regra
- Planilha Dra. Tatiana (Anna/Tatiana/Daniela/Lienne): Terceiros, Coligadas (inclui Adm e Coligadas), Acordo Extrajudicial e Sudeste — TRT 1, 2, 3, 15 e 17.
- Planilha Dra. Priscila (Renata/Taís/Priscila/Paula): Ações Corporativas, Complementação de Aposentadoria e Outros Estados (demais TRTs, ex.: Noroeste Sul).
- Ordem de decisão: primeiro o assunto (Terceiros, Coligadas, Acordos, Corporativos, Complementação); se a equipe não for nenhum desses (Sudeste, Noroeste Sul, Execução, Especiais, vazia), decide a região do TRT pelo número do processo (posições 15–16 do CNJ).

## O que muda
1. Pautas novas vindas da rotina do DJEN Servidor passam a ir para a planilha da equipe certa automaticamente.
2. O botão "Atualizar com a planilha da equipe" da Dra. Priscila deixa de apagar as pautas vindas do DJEN; troca só as que vieram da planilha.
3. Pautas já gravadas pela rotina do DJEN (cerca de 800) são redistribuídas uma vez, com cópia de segurança antes. Pautas carregadas por planilha não mudam.
4. Botão para mudar uma pauta de equipe manualmente, caso a regra erre.

## Detalhes técnicos
- Função SQL `equipe_da_pauta(equipe text, numero text)` com a regra; chamada no trigger `trg_pautas_tst_padrao` só quando `origem = 'djen_auto'` e a linha é nova.
- Aba: pauta DJEN na Priscila entra na aba `prazos`.
- `gravarPriscila` passa a apagar com `origem = 'planilha'`.
- Backfill via run_sql com backup `backup_planilha_equipe_djen_<data>`.
- Teste da regra (TRT 2 Sudeste → tatiana; TRT 4 Noroeste Sul → priscila; Corporativas TRT 2 → priscila; Terceiros TRT 4 → tatiana).
