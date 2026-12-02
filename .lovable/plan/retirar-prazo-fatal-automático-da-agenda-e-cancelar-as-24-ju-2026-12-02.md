# Retirar "[PRAZO FATAL]" automático da agenda e cancelar as 24 "JUNTEI PROCURAÇÃO"

## 1) Parar de gerar "[PRAZO FATAL]" sozinho
Hoje a agenda (Painel, Minhas Responsabilidades e demais telas que usam a agenda unificada) cria um item "[PRAZO FATAL] número" para todo processo com o campo Data Fatal preenchido. Esses itens deixam de aparecer em todas as visões, cartões totalizadores e exportações.

- O campo Data Fatal continua na ficha do processo e nas telas próprias do TST (Prazos TST / Kanban), sem mudança.
- Nenhum dado é apagado; só a agenda deixa de exibir.

## 2) Cancelar as 24 atividades "JUNTEI PROCURAÇÃO" (Dra. Renata Oficial)
Alvo: tarefas da Coordenação Dra. Renata Oficial, origem planilha_santander_2026, vencimento entre 01/12/2026 e 31/12/2026, situação pendente (24 itens hoje; recontar antes).

- Criar backup `backup_juntei_procuracao_renata_20261202` com id, situação e data de atualização anteriores.
- Mudar a situação para "cancelado", sem notificações.
- Conferir a contagem depois e informar a lista.

## Detalhes técnicos
- `src/hooks/useAgendaUnificada.ts`: remover/desligar a fonte `prazos_tst` (bloco "BUSCAR PRAZOS FATAIS TST"), retornando lista vazia, nos modos RPC e consulta direta; manter o resto da paginação consistente (`fonteCheia` não é marcado por essa fonte).
- Limpar o cache pessoal do Painel (IndexedDB) incrementando a versão da chave, para os itens antigos sumirem na hora.
- Registrar regra no AGENTS.md: agenda não gera itens a partir de `processos.data_fatal`.
- Cancelamento via SQL com backup prévio; desabilitar disparo de notificação só para essa operação (session_replication_role ou flag usada nas restaurações anteriores).
