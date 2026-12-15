# Cadastrar as buscas por processo da planilha "Paixão Cortes - 07-12" e listar os números inválidos

## O que foi conferido agora

- A planilha tem 9.072 linhas, com 8.910 números de processo completos e diferentes.
- A Coordenação Dra. Renata Oficial tem hoje 533 buscas por processo, todas ativas. Delas, 226 são de processos da planilha.
- Faltam 8.684 processos sem busca.
- 20 linhas (18 números diferentes) estão com o número incompleto: 13 na numeração antiga de 17 dígitos, 3 com dígitos faltando, 4 que são números de reclamação ou recurso (ex.: "RCL 90711", "90.640") e 1 no formato "0989/1989".
- 1 número está completo, mas o dígito verificador não confere: 0000417-02.2012.5.09.0018. Com erro de digitação, a busca nunca encontraria nada.

## O que será feito

1. Cadastrar uma busca por processo para cada um dos processos válidos que faltam (até 8.684, sem o número com dígito verificador errado), com:
   - tribunal TST;
   - Coordenação Dra. Renata Oficial;
   - situação ativa;
   - descrição "BASE PAIXÃO CORTES 07/12", para ser fácil localizar e filtrar depois;
   - número no formato padrão (0000000-00.0000.0.00.0000).
2. Não repetir nenhuma busca: quem já tem busca na coordenação (as 226) fica como está, e as buscas existentes não são alteradas.
3. Guardar a relação do que foi cadastrado numa tabela de backup datada, para ser possível desfazer só esse lote se for preciso.
4. Gerar a planilha "Processos_invalidos_Paixao_Cortes_07-12.xlsx" com as 21 linhas que não entram, com: linha da planilha original, Handle Dossiê, Dossiê, número como está escrito, Comarca, UF, Equipe e o motivo (numeração antiga, número incompleto, não é número de processo, dígito verificador não confere).
5. Conferir ao final: total de buscas por processo da coordenação, nenhuma repetida, nenhuma sem tribunal, e todos os válidos da planilha com busca.

## Ponto de atenção

Hoje o sistema inteiro tem 724 buscas por processo ativas, e cada rodada do DJEN Servidor leva cerca de 50 minutos. Com mais 8.684, o volume de buscas por processo fica 13 vezes maior, e as rodadas vão demorar bem mais. Não é possível dizer o tempo exato antes de rodar.

Por isso, depois do cadastro, a primeira rodada será acompanhada: tempo total, se terminou e se houve recusa do DJEN por excesso de consultas. As buscas por processo rodam depois das buscas por parte e advogado, então estas continuam saindo primeiro. Se a rodada não terminar a tempo da seguinte, o caminho é trazer um ajuste (por exemplo, rodar esse lote uma vez por dia), para você decidir.

## Detalhes técnicos

- Inserção em `monitoramentos_djen` (`tipo = 'processo'`, `tribunais = {TST}`, `coordenacao_id = b0f690ad-68da-43d7-af5f-9adafeab3fd5`, `ativo = true`), em lotes, com `NOT EXISTS` por dígitos do número na coordenação.
- `criado_por`: o coordenador da coordenação, mesma regra da função `criar_busca_djen_segredo_justica`.
- Backup: `backup_buscas_djen_planilha_20261215` (id da busca, número, data), criado por migração com RLS só para admin.
- Validação: 20 dígitos e dígito verificador pelo módulo 97 do CNJ.
- Nenhuma mudança em telas ou no código do robô.
