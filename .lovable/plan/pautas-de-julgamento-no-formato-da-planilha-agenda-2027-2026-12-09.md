# Pautas de Julgamento no formato da planilha "Agenda 2027"

## O que muda para as advogadas
- A tela vira uma grade igual ao Excel, com as abas **Agenda**, **Audiências** e **Dispensas** do modelo.
- Colunas do modelo primeiro (PUB, FATAL, DOSSIÊ, PROCESSO, RECLAMADA … RESPONSÁVEL), com as colunas atuais da pauta (relator, sessão, sustentação oral etc.) logo depois, à direita.
- Mesmas cores, fontes e larguras do modelo: Calibri 12, cabeçalho vermelho com letra branca, bordas e alinhamento iguais aos da planilha.
- Na aba Agenda, sempre uma linha vazia separando processos de dias diferentes. Essa linha só aparece na tela e não é gravada.

## Edição como no Excel
- Clicar numa célula e digitar. Enter/Tab/setas andam entre células.
- Selecionar várias células (arrastar ou Shift+clique) e:
  - colar um bloco copiado do Excel;
  - apagar com Delete;
  - preencher todas com o mesmo valor (Ctrl+Enter) ou arrastar o canto para copiar para baixo.
- Desfazer/refazer (Ctrl+Z / Ctrl+Y) na sessão.
- Salva sozinho célula a célula, com aviso no topo se algo falhar. Sem botão "Editar", seguindo a regra de edição direta.
- Filtro e ordenação por coluna no cabeçalho, cabeçalho e primeiras colunas fixos ao rolar.
- Exportar baixa um .xlsx idêntico ao modelo, com as três abas e as linhas separadoras.

## Dados
- As pautas já gravadas continuam iguais. Nada é apagado.
- As colunas do modelo que ainda não existem na pauta ganham campos novos. Antes, eu confiro quais já existem (por exemplo DOSSIÊ, RESPONSÁVEL e PROCESSO) para não duplicar.
- A distribuição entre Agenda, Audiências e Dispensas segue um campo "aba", com o padrão Agenda. As advogadas podem mover linhas entre abas.
- As regras de padronização da pauta (formato do relator, nomes da equipe, maiúsculas) continuam valendo em toda gravação.

## Etapas
1. Conferir o modelo célula a célula (cores exatas, larguras, formato de datas) e as colunas atuais de `pautas_tst`.
2. Incluir os campos que faltam e o campo "aba", com cópia de segurança antes.
3. Montar a grade com as três abas, o estilo do modelo e a linha separadora por dia.
4. Edição em massa, colagem do Excel, desfazer e salvamento automático.
5. Exportação idêntica ao modelo.
6. Atualizar a versão no menu e testar com dados reais.

## Detalhes técnicos
- Grade própria com virtualização de linhas (`@tanstack/react-virtual`) para aguentar milhares de linhas. Seleção retangular em estado local, colagem pelo `clipboardData` em TSV.
- Gravação em lote via `update` por ID, em grupos de 200, conferindo as linhas retornadas para não ter sucesso falso por RLS; `await invalidateQueries` antes de confirmar.
- Estilos do modelo extraídos para `src/lib/estiloAgendaPautas.ts`, usados pela grade e pela exportação (`xlsx-js-style`/`exceljs`), para tela e planilha não divergirem.
- Migração: colunas novas em `pautas_tst` + `aba text default 'agenda'`, com backup prévio. O trigger `trg_pautas_tst_padrao` continua aplicando a padronização.
