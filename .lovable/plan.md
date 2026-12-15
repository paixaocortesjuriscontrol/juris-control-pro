# Inativar as buscas por processo da planilha na Coordenação Dra. Renata Oficial

## O que será feito

1. Inativar as 8.683 buscas por processo cadastradas a partir da planilha "Paixão Cortes - 07-12" (descrição "BASE PAIXÃO CORTES 07/12") na Coordenação Dra. Renata Oficial.
2. As buscas ficam inativas, não apagadas: continuam na lista do DJEN Termos e podem ser religadas depois, uma a uma ou todas de volta.

## O que não muda

- As 157 buscas por processo de Segredo de Justiça continuam ativas no TST.
- As 376 buscas por processo antigas continuam ativas.
- Os termos de parte, advogado e palavra-chave (70 ativos e 215 já inativos) ficam como estão.
- Nenhuma publicação já encontrada é apagada.
- Buscas de outras coordenações não são tocadas.

## Regra do Segredo de Justiça

Verificar o que a regra automática faz quando um processo com busca inativa é marcado como Segredo de Justiça na Distribuição TST. Se ela hoje não religa a busca inativa, ajustar para religar (sem criar repetida e sem mexer em busca arquivada), para que nenhum segredo fique sem acompanhamento.

## Conferência ao final

- Buscas por processo ativas na coordenação: 533 (157 de segredo + 376 antigas).
- Buscas da planilha ativas: 0.
- Segredos de Justiça com busca ativa no TST: 157 de 157.
- Termos de parte, advogado e palavra-chave: mesmos números de antes.

## Detalhes técnicos

- Alteração de dados em `monitoramentos_djen`: `ativo = false` onde `coordenacao_id = 'b0f690ad-68da-43d7-af5f-9adafeab3fd5'`, `tipo = 'processo'`, `descricao = 'BASE PAIXÃO CORTES 07/12'` e `ativo = true`, excluindo números marcados com `segredo_justica` em `dados_benner` (hoje nenhum dos 8.683 é segredo).
- Usa `ativo`, não `arquivado`: o trigger `tg_monitoramentos_djen_restrict_archive` exige admin logado para arquivar; `ativo` não tem essa trava. A alteração fica registrada pelo `trg_monitoramentos_djen_audit`.
- Reversão: `ativo = true` com o mesmo filtro de descrição.
- Se necessário, migração ajustando `criar_busca_djen_segredo_justica()` para religar busca existente inativa e não arquivada; registrar a regra no `AGENTS.md` de `src/components/distribuicao-tst/` e na memória do Segredo de Justiça.
