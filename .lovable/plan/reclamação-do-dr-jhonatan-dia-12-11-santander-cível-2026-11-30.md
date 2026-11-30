# Reclamação do Dr. Jhonatan — dia 12/11 (Santander Cível)

## O que foi conferido no banco
- No Juris Control, a Santander Cível tem 137 tarefas/prazos com vencimento em 12/11/2026. Todas vieram da importação "Projuris Backup Tarefas Santander Cível" de 25/11 às 08:07 (BRT).
- Situação delas: 77 pendentes, 44 cumpridas, 9 canceladas e 7 em outras situações. Nenhuma audiência tem data em 12/11 nessa coordenação.
- No Projuris aparecem 213 itens nesse dia (185 tarefas, 13 audiências e 15 compromissos), todos concluídos.

## Conclusão
- A reclamação procede. As 77 pendentes chegaram como pendentes porque o arquivo de backup trazia essas tarefas assim. A importação respeitou o arquivo, mas o backup estava desatualizado em relação ao Projuris de hoje. É a mesma suspeita do Dr. Jhonatan.
- A diferença 213 × 137 se explica assim: as 13 audiências e os 15 compromissos desse dia não vieram como tarefas, e parte das tarefas ficou fora do backup ou foi filtrada.

## Etapa 0 (prioridade) — Corrigir os números dos cartões do Painel
O que o cartão mostra hoje, conferido no código:
- O número grande (ex.: 916 Tarefas, 777 Prazos) conta só itens em aberto do mês inteiro carregado. Ele ignora o filtro de coordenação, a busca e o tipo escolhido.
- O número pequeno depois da barra (ex.: /82, /50, /4) conta exatamente o que está na lista. Na tela do Dr. Jhonatan: 82 + 50 + 4 = 136, que é o "136 resultados" do rodapé.
- Por isso os cartões parecem não bater com a lista: são duas contagens com regras diferentes, sem nenhum rótulo explicando.

Correção:
- O número principal passa a ser o da lista, com os mesmos filtros, período e coordenação. Assim, a soma dos cartões dá o total da lista.
- Ao lado, entra a quantidade de itens em aberto desse mesmo recorte, com o texto "X em aberto". Ela deixa de usar o mês inteiro sem filtros.
- Eventos deixam de mostrar 23 quando a lista mostra 0.
- Teste automático: a soma dos cartões é igual ao total da lista, e o número de itens em aberto nunca passa do total.

## Etapa 1 — Relatório para conferência (sem alterar nada)
- Gerar um Excel com as 137 tarefas de 12/11, com código TAR, processo, título, responsável e situação no Juris Control, destacando as 77 pendentes.
- Na mesma planilha, comparar os dias de 01/11 a 13/11, mostrando o total por dia e as pendentes por dia, para ver se o problema se repete em outros dias.

## Etapa 2 — Corrigir as situações (depende de um arquivo novo)
- O Dr. Jhonatan exporta do Projuris a "Lista de atividades" atualizada do período até 13/11.
- Depois, só as tarefas de origem Projuris que ninguém da equipe alterou no Juris Control passam para a situação do Projuris. As alteradas pela equipe ficam numa lista à parte. Antes, é feito um backup das situações e ninguém é notificado.

## Etapa 3 — Contagem por tipo em cima da lista do Painel
- Acima da lista do Painel de Controle, entra uma barra igual à do Projuris: Todos (N), Tarefas (N), Prazos (N), Audiências (N), Eventos (N), Atas (N).
- Os números seguem os filtros e o período em uso. Clicar num tipo filtra a lista.
- O "136 resultados" deixa de ficar só no rodapé.

## Detalhes técnicos
- Contagem calculada a partir dos itens já carregados da agenda unificada (mesma fonte do rodapé), sem consulta nova, usando `corKeyItem`/`isItemAta` para separar Ata de Tarefa.
- A Etapa 2 usa um script com backup em uma tabela `backup_status_tarefas_projuris_<data>`, com `identificador_projuris` como chave e verificação em `auditoria_tarefas` para pular as tarefas alteradas pela equipe.
