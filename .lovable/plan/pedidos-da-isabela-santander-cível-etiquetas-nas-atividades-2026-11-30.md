# Pedidos da Isabela (Santander Cível): etiquetas nas atividades e processos vinculados

## O que já existe hoje (confirmado)
- O sistema já guarda etiquetas por atividade (tarefas, prazos, audiências e eventos têm etiquetas próprias, separadas das do processo).
- A etiqueta URGENTE da Santander Cível já está liberada para processos, atividades e publicações.
- A tela de criar a atividade (painel lateral usado no Painel, na ficha do processo e na Análise DJ) não mostra o seletor de etiquetas. Por isso parece que só dá para etiquetar o processo.
- Ainda não existe nenhuma forma de vincular um processo a outro.

## 2. Etiqueta só na atividade
- Colocar o campo "Etiquetas" no painel de criar e no de editar atividade. Ele mostra só as etiquetas liberadas para atividades e grava apenas na atividade, sem mexer no processo.
- Mostrar as etiquetas da atividade na ficha completa, no modo Lista e no calendário, separadas das etiquetas do processo.

## 3. Etiquetas na segunda tela do DJ
- Na Análise DJ, quando a pessoa clica para criar o agendamento, mostrar no topo do painel as etiquetas da publicação e do processo (só para ver).
- Mostrar também o campo da etiqueta da atividade nova (item 2).

## 4. Vincular processos (apensos)
- Na ficha do processo, uma nova seção "Processos vinculados" com:
  - "Vincular processo existente": busca pelo número e pede o tipo do vínculo.
  - "Criar processo vinculado": cadastra um processo novo, com pasta própria, já ligado ao principal. Cliente, coordenação e partes vêm pré-preenchidos e podem ser trocados.
- Tipos de vínculo: Agravo de Instrumento, Cumprimento de Sentença, Apenso, Recurso, Incidente, Execução, Embargos, Outro (com descrição livre).
- O vínculo aparece nos dois processos, com link para abrir o outro e o tipo indicado ("principal de" / "vinculado a"). Pode ser removido com confirmação.
- Criar e remover vínculos fica registrado na auditoria.

## Detalhes técnicos
- Item 2: reaproveitar `EtiquetaPicker` com o filtro `modulos` contendo `itens`, ligado ao `etiquetas_itens` (entidade tarefa/prazo/evento/audiencia) em `NovoItemPanel` e `EdicaoItemPanel`. Na criação, gravar as etiquetas depois de inserir o item. Sem mudança no banco.
- Item 3: em `AnaliseDjen.tsx`, passar as etiquetas já carregadas (entidade publicação + processo) para o painel de agendamento, só para leitura.
- Item 4: migration nova:
  - tabela `processos_vinculos`: id, processo_origem_id, processo_vinculado_id, tipo_vinculo text, descricao text, created_by, created_at. Ter unique no par, check origem ≠ vinculado e índices nas duas colunas.
  - GRANT para authenticated/service_role e RLS: leitura e criação para quem acessa um dos processos (`can_access_processo`); remoção pelo criador, coordenador ou admin.
  - trigger de auditoria igual ao dos itens.
  - componente `ProcessosVinculadosSection` em `ProcessoDetalhesCompletos`.
- Sem alteração em dados existentes.
