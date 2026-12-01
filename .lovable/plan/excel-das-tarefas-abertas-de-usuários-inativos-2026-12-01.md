# Excel das tarefas abertas de usuários inativos

Gerar um arquivo para conferência, somente leitura (nada é alterado no sistema).

## Conteúdo
- Usuários: Isaac Silva (43), Ana Luiza Ribeiro (10), Eduardo Torres (1) — 54 tarefas abertas.
- Aba "Resumo": usuário, quantidade de tarefas abertas, por coordenação.
- Aba "Tarefas abertas": uma linha por tarefa e usuário, com usuário inativo, papel (responsável/envolvido), título, tipo, situação, data/prazo (DD/MM/AAAA, BRT), número do processo, cliente, coordenação, demais responsáveis/envolvidos ativos.

## Detalhes técnicos
- Fonte: tarefa_responsaveis + tarefa_envolvidos ligados a tarefas com situação fora de cumprido, cancelado, protocolado, baixado, concluido_sem_sucesso, cancelado_oculto, verificado, tratado; usuários com profiles.ativo = false.
- Arquivo: /mnt/documents/tarefas_abertas_usuarios_inativos.xlsx (Arial, cabeçalho em negrito, filtros).
