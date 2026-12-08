# Busca da Jéssica: atividades sem processo ligado

## O que foi conferido no banco
- 1000761-15.2023.5.02.0717: processo cadastrado, mas nenhuma atividade ligada a ele e nenhuma atividade com esse número no título ou nas observações.
- 1001513-71.2024.5.02.0710: processo não cadastrado; nenhuma atividade com esse número no texto.
- 0132800-05.2009.5.02.0031: processo cadastrado; só há uma atividade antiga ("ACÓRDÃO AP", criada em 26/10), de outra pessoa.
- Em 03/12 a Jéssica criou 5 atividades sem processo ligado e com observações em branco: PREPARO + CONTINGÊNCIA e ACÓRDÃO - EDS (data base 03/12, 15h38), PREPARO + CONTINGÊNCIA e ACÓRDÃO - EDS (data base 01/12, 15h51) e TST - MANIFESTAÇÃO AO AGRAVO (data base 03/12, 16h31). Provavelmente são essas. Como não guardam número nenhum, nenhuma busca pelo número as encontra.
- A busca por número no Painel só olha o processo ligado. O número digitado nas observações (como ela faz quando o processo não está cadastrado) é ignorado.

## Mudanças
1. Busca por número no Painel de Controle e em Minhas Responsabilidades passa a olhar também título, descrição e observações (só dígitos, ignorando pontos e traços).
2. Na criação de tarefa/prazo sem processo ligado, quando há um número completo nas observações e ele existe em Processos e Casos, o item é ligado sozinho a esse processo (mesmas proteções das audiências: 20 dígitos, um único processo, vínculo existente nunca trocado).
3. Ligar as atividades antigas que já têm número completo nas observações, com backup e prévia da contagem antes de gravar.
4. Responder à Jéssica que as 5 atividades de 03/12 não têm número; ela precisa abrir cada uma e informar o processo ou o número.

## Detalhes técnicos
- `PainelControle.tsx` (~linha 1186): incluir `titulo`, `descricao`, `observacoes` em `numeros` do filtro `buscaProcessoDigits`; mesmo ajuste no filtro de Minhas Responsabilidades.
- Migração: função/trigger `BEFORE INSERT OR UPDATE OF observacoes, processo_id` em `tarefas`, extraindo CNJ com `extract_cnj_from_text` e resolvendo com `find_processo_by_digits`; backup `backup_vinculo_tarefas_obs_20261208` antes do preenchimento.
- Teste `node:test` da extração/casamento de número.
