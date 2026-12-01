# Substituídos nas execuções de ação coletiva (pedido da Dra. Beatriz Costa)

## Entendimento
Nas execuções individuais de ação coletiva, o polo ativo mostra o sindicato, mas quem é representado é uma pessoa física (o substituído). A planilha enviada traz 8.820 processos, cada um com: número do processo, número provisório (388 casos), número do processo coletivo de origem, nome do substituído e fase.

## O que será feito
1. **Campo "Substituído"** na ficha do processo, logo abaixo do polo ativo, editável direto na tela. Também aparece o "Processo coletivo de origem".
2. **Exibição**: nas listas, buscas, ficha e Painel, o polo ativo passa a aparecer como "SINDICATO X — substituído: FULANO". A busca por nome encontra o processo pelo nome do substituído.
3. **Carga da planilha**: localizar cada processo pelo número (só dígitos; se não achar, pelo número provisório) e gravar o substituído e o processo coletivo. Nada é sobrescrito se já houver substituído preenchido. Antes, backup.
4. **Relatório de conferência (Excel)**: encontrados e gravados, não encontrados no sistema, números inválidos (cerca de 365 linhas não têm 20 dígitos) e processos achados em mais de uma coordenação.
5. A fase da planilha não altera a situação dos processos (só informativa no relatório).

## Detalhes técnicos
- Novas colunas em `processos`: `substituido_nome text`, `processo_coletivo_origem text`. Também grava uma linha em `processos_partes` (polo ativo, `fonte='planilha_substituidos'`, `raw={tipo:'substituido'}`) para os e-mails/WhatsApp de Acompanhamento Especial mostrarem o nome.
- Carga via SQL em lotes, com tabela de backup `backup_substituidos_<data>`; correspondência por `find_processo_by_digits`.
- Ajustes de exibição em `ProcessoVisaoGeralForm.tsx`, `ProcessoPartesTab.tsx`, listagem de processos e exportações.

## Pendente de decisão
- Confirmar se a carga vale para todas as coordenações ou só para a Coordenação Dra. Beatriz Costa.
