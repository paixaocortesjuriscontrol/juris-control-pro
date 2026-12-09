# Planilha de clientes duplicados para conferência

## Objetivo
Gerar uma planilha Excel com todos os clientes que parecem repetidos, para a advogada marcar qual cadastro é o correto. Nada é alterado no sistema nesta etapa.

## Como os repetidos são encontrados
Dois cadastros são agrupados quando o nome fica igual depois de:
- tirar acentos (PAIXÃO = PAIXAO);
- ignorar maiúsculas/minúsculas;
- ignorar pontuação e espaços (S.A. = S/A = S A = SA).

## Planilha `clientes_duplicados_para_conferencia.xlsx` (nos seus Arquivos)
- **Aba Instruções**: como preencher.
- **Aba Duplicados**: uma linha por cadastro, agrupados, com:
  Grupo, Nome cadastrado, CPF/CNPJ, Nº de processos, Coordenações vinculadas, Data de cadastro, coluna **"MANTER? (SIM)"** em branco para a advogada marcar um por grupo, e coluna **"Observação"**.
- Grupos com cores alternadas, Calibri, centralizado, com filtro.
- **Aba Resumo**: total de grupos e de cadastros envolvidos.

## Depois (outra etapa, só com a planilha preenchida)
Com a planilha de volta, unificar cada grupo no cadastro marcado: mover processos, coordenações, pastas, etiquetas e usuários do cliente, com backup e sem apagar nada até a conferência.

## Detalhes técnicos
- Consulta em `clientes` com contagens de `processos.cliente_id` e `clientes_coordenacoes`; normalização com `unaccent` + `regexp_replace` para só letras e números.
- Geração com Python/openpyxl em /mnt/documents.
