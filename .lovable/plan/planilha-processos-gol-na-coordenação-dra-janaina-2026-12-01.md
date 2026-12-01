# Planilha: processos GOL na Coordenação Dra. Janaina

Gerar um Excel somente para conferência. Nada é alterado no sistema.

## Conteúdo
- Aba "Resumo": total (257), ativos, quantos por coordenação GOL e quantos só têm cliente Gol.
- Aba "Processos": uma linha por processo (257), com número, cliente, situação, coordenações GOL em que também está e uma marcação para o caso sem nenhuma coordenação GOL.

## Detalhes técnicos
- Consulta somente leitura: `processos` com coordenacao_id = Dra. Janaina, e cliente com nome Gol ou vínculo em `processos_coordenacoes_responsaveis` com uma coordenação GOL.
- Arquivo: /mnt/documents/processos_gol_na_coord_janaina.xlsx (Arial, cabeçalho fixo, filtros).
