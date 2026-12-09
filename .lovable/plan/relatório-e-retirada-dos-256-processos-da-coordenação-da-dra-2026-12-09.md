# Relatório e retirada dos 256 processos da coordenação da Dra. Janaina

## Etapa 1 — Relatório Excel (antes de qualquer mudança)
Arquivo `atividades_processos_janaina_GOL.xlsx`, entregue nos seus Arquivos, a partir dos 256 números da planilha enviada:
- Aba **Resumo**: total de processos, atividades por tipo e por situação, quantas estão na coordenação da Dra. Janaina e quantas na GOL.
- Aba **Processos**: número, cliente, coordenação principal atual, coordenações responsáveis, quantidade de atividades.
- Aba **Atividades**: uma linha por tarefa, prazo, ata, audiência e evento — processo, tipo, título, situação, data limite, prazo fatal, coordenação da atividade, responsáveis, envolvidos e quem cadastrou.
- Aba **Responsáveis**: cada pessoa com quantas atividades tem nesses processos e em qual coordenação ela está.
Datas em DD/MM/AAAA, horário de Brasília. Nada é alterado nesta etapa; você confere antes de seguir.

## Etapa 2 — Retirada (só depois da sua aprovação do relatório)
- Backup de tudo que vai mudar.
- 132 processos com a Dra. Janaina como principal passam para a Coordenação GOL.
- A coordenação dela sai das coordenações responsáveis dos 256 processos.
- Atividades: você decide depois de ver o relatório se vão para a GOL ou ficam na coordenação dela.
- Responsáveis e envolvidos das atividades não mudam; nada é apagado; outros processos dela ficam intactos.
- Conferência final com contagens antes/depois.

## Detalhes técnicos
- Filtro por `processos.numero` igual à lista; atividades por `processo_id` em `tarefas`, `audiencias_detectadas`, `eventos_agenda`; nomes via `profiles_basic`; participantes em `tarefa_responsaveis`/`tarefa_envolvidos`, `audiencia_envolvidos`, `evento_responsaveis`/`evento_envolvidos`.
- Planilha gerada com openpyxl em /tmp e copiada para /mnt/documents.
