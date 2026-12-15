# Busca automática no DJEN Termos para processos em Segredo de Justiça

## O que foi conferido agora

- Na Distribuição TST há 157 processos marcados como Segredo de Justiça, todos com número completo.
- 54 deles já têm busca por processo ativa na Coordenação Dra. Renata Oficial; faltam 103.
- As buscas vêm sendo cadastradas à mão, com a descrição "SEGREDO DE JUSTIÇA" (33 até agora, a última em 15/12/2026 às 12h45 BRT). Essas 33 estão sem tribunal preenchido; as demais buscas por processo da coordenação usam o tribunal TST.

## O que muda

1. Regra automática: sempre que um processo da Distribuição TST ficar marcado como Segredo de Justiça, o sistema cadastra uma busca por processo no DJEN Termos:
   - coordenação: Coordenação Dra. Renata Oficial
   - tribunal: TST
   - termo: número do processo no formato CNJ
   - descrição: "SEGREDO DE JUSTIÇA"
   - ativa
2. Vale para qualquer caminho que marque o processo: a caixa na ficha, a importação de planilha e o preenchimento vindo da Judit.
3. Sem duplicar: se a coordenação já tem busca por esse número (ativa ou arquivada), nada é criado. Uma busca arquivada não é reativada sozinha.
4. Desmarcar o Segredo de Justiça não apaga nem desativa a busca; ela continua até alguém arquivar no DJEN Termos.
5. Processo sem número completo (20 dígitos) não gera busca.
6. Carga inicial: cadastrar as 103 buscas que faltam, com os mesmos dados acima.
7. Aviso na tela: ao marcar a caixa na Distribuição TST, mostrar "Busca no DJEN Termos cadastrada para a Coordenação Dra. Renata Oficial" (ou "já existia").

As 33 buscas manuais sem tribunal ficam como estão.

## Detalhes técnicos

- Migração com função `criar_busca_djen_segredo_justica()` (SECURITY DEFINER, `search_path = public`) e trigger `AFTER INSERT OR UPDATE OF segredo_justica, processo ON dados_benner`, agindo só quando `NEW.segredo_justica IS TRUE` e o número tem 20 dígitos.
- Comparação por dígitos (`regexp_replace(termo_busca,'\D','','g')`) com `tipo = 'processo'` e `coordenacao_id = b0f690ad-68da-43d7-af5f-9adafeab3fd5`.
- `criado_por` é obrigatório: usa `auth.uid()`; em cargas sem sessão, usa o coordenador da coordenação (conferir `coordenadores_da_coordenacao` antes de escrever a função).
- A carga inicial entra na mesma migração, com `INSERT ... SELECT DISTINCT` dos números que faltam; as linhas novas passam pelo `trg_monitoramentos_djen_audit` já existente.
- Antes de aplicar, conferir no motor (`monitor-servidor/engines/paralela.js`) como busca por processo trata `tribunais = ['TST']`, igual às 170 já existentes.
- Aviso na tela em `DistribuicaoTstDetail.tsx` / `DadosBennerForm.tsx`, lendo o resultado após salvar.
- Regra registrada em `AGENTS.md` e na memória do projeto; versão nova em `src/constants/version.ts`.

## Verificação

- Consulta após a migração: 157 processos em segredo, 157 com busca na coordenação.
- Teste no banco: marcar um processo de teste cria uma busca; marcar de novo não duplica; desmarcar não remove.

## Ideias opcionais

- Preencher o tribunal TST nas 33 buscas manuais que estão sem tribunal.
- Desativar a busca quando o processo sair do Segredo de Justiça.
