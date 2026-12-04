# Processos ativos da Distribuição TST em Processos e Casos

## Situação hoje
- A Distribuição TST usa uma tabela própria (`dados_benner`), e Processos e Casos usa outra (`processos`). Nada liga uma à outra.
- Na Distribuição TST, cerca de 2.800 registros estão com situação "Ativo", escrita de várias formas (Ativo, ATIVO, ativo). Outros 13 mil são rascunhos sem situação informada.

## Como fazer a junção (recomendado: vínculo e não cópia solta)
1. Cada registro ativo da Distribuição TST fica ligado a um processo de Processos e Casos, pelo número CNJ (só os dígitos).
   - Se o processo já existe em Processos e Casos, ele só é vinculado. Nada é duplicado e o cadastro atual fica como está.
   - Se não existe, o sistema cria o processo com o número, as partes (reclamante e reclamada), a coordenação e o dossiê da Distribuição TST, além de turma, relator e data de distribuição.
2. Daqui para frente, o vínculo é automático: quando um registro vira ou é importado como "Ativo", o processo aparece em Processos e Casos. Quando o dossiê, a turma ou o relator mudam na Distribuição TST, os campos correspondentes são atualizados no processo, mas só os que estiverem vazios ou que vieram do TST.
3. Em Processos e Casos, esses processos ganham uma marca "TST" e um filtro "Da Distribuição TST". A ficha do processo mostra um atalho para o registro da Distribuição TST, e o registro da Distribuição TST mostra um atalho para a ficha.
4. Registro arquivado ou que deixa de ser ativo não apaga o processo. Só tira a marca de ativo da Distribuição TST.
5. A carga inicial é feita com backup e um relatório em planilha: quantos foram vinculados, quantos foram criados e quais números estavam inválidos (por exemplo, 2.05164E+16). Os inválidos ficam de fora até alguém corrigir.

## Por que não juntar só na tela
Dá para mostrar as duas tabelas numa única lista, mas aí tarefas, prazos, publicações, etiquetas e responsáveis não funcionariam nos registros vindos do TST, porque tudo isso se apoia no cadastro de processos. O vínculo dá a esses registros as mesmas funções dos demais processos.

## Detalhes técnicos
- Migração: coluna `dados_benner.processo_id uuid references processos(id)` com índice. Índice por expressão com os dígitos de `processos.numero` para a busca.
- Função `vincular_dados_benner_processo(id)`, SECURITY DEFINER e com checagem de coordenação. Ela normaliza `situacao_processo` com `lower(trim())`, procura o processo pelos dígitos e, se não encontrar, insere em `processos`. Grava o vínculo. Fica no padrão de "nunca sobrescrever campos preenchidos".
- Trigger AFTER INSERT/UPDATE OF situacao_processo, processo, dossie em `dados_benner` chamando a função.
- Backfill em lotes de 200, com tabela de backup `backup_vinculo_tst_processos_<data>`. Sem apagar nada e respeitando o isolamento por coordenação.
- Tela: filtro e marca em Processos e Casos (uso de `dados_benner.processo_id`) e atalho cruzado nas duas fichas.
- O AGENTS.md registra a regra do vínculo.

## Ponto em aberto
Em qual coordenação ficam os processos criados: na do registro TST (padrão deste plano) ou numa coordenação fixa.
