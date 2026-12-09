# Preencher a coluna PUB das Pautas de Julgamento

## Objetivo
Quando a coluna PUB estiver vazia, o sistema preenche com a data da publicação de onde a pauta veio. Uma data digitada pela advogada nunca é substituída. A coluna FATAL fica como está até a equipe definir a regra.

## Situação atual (conferida no banco)
- 727 pautas vieram automaticamente do DJEN/DEJT e estão ligadas à publicação. Todas estão com a PUB vazia, e dá para preencher todas.
- 2.192 pautas vieram de planilhas importadas e não estão ligadas a nenhuma publicação. Nelas a data não pode ser descoberta, e a PUB continua vazia até alguém digitar.

## O que muda
1. Pautas novas: ao entrar uma pauta ligada a uma publicação, a PUB já vem preenchida com a data da publicação.
2. Pautas existentes: as 727 que estão vazias são preenchidas uma vez. Antes, guardamos uma cópia de segurança.
3. Se a PUB for apagada numa pauta ligada a uma publicação, ela volta a ser preenchida com a data da publicação.

## Detalhes técnicos
- A regra vai no trigger que já existe, `trg_pautas_tst_padrao`: se `data_publicacao` for nulo e `publicacao_djen_id` estiver preenchido, ele usa `publicacoes_djen.data_publicacao`, ou `data_disponibilizacao` quando a primeira faltar. As datas são convertidas para BRT.
- O backfill grava antes a tabela `backup_pub_pautas_tst_20261209` (id), com RLS ligada, e depois faz `UPDATE ... WHERE data_publicacao IS NULL`.
- A regra fica registrada em `src/components/pautas-tst/AGENTS.md`, e a versão do menu sobe.
- Para conferir: contar as linhas com PUB preenchida e abrir a grade.

## Fica para depois
- A regra da coluna FATAL, depois que a equipe confirmar o prazo.
