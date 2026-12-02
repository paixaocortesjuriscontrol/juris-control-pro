# Cadastro dos compromissos Projuris 01/11 a 13/11 – Santander Cível

## O que veio na planilha
- 139 compromissos, todos "Concluído com sucesso": 96 eventos, 32 audiências, 11 tarefas.
- Datas de início entre 23/10 e 13/11/2026 (7 começam antes de 01/11, mas terminam no período); concluídos entre 03/11 e 14/11.
- 44 trazem o número do processo nas observações; os demais ficam sem processo vinculado, com aviso nas observações.
- Responsáveis por nome (vários com mais de uma pessoa, um com toda a equipe).

## Passos
1. Conferir duplicidade: procurar cada código TAR (e o código interno do Projuris, quando houver) nas tarefas, eventos e audiências da Santander Cível. Os que já existirem não são recriados; entram numa aba de conferência.
2. Backup das tabelas tocadas antes de gravar.
3. Cadastrar na Santander Cível, sem notificações:
   - EVENTO → evento da agenda; AUDIÊNCIA → audiência; TAREFA → tarefa.
   - Título, observações, data/hora do compromisso, data de término, data de conclusão (horário de Brasília), situação concluída com sucesso, origem Projuris, código TAR nas observações.
   - Processo vinculado pelo número encontrado nas observações.
   - Responsáveis mapeados pelo nome para os usuários da coordenação (inativos como Isaac Silva e Eduardo Torres incluídos pelo cadastro existente).
4. Gerar planilha de conferência: Resumo, Cadastradas, Já existiam, Sem processo, Responsáveis não encontrados.

## Fora do escopo
- Nada fora da Santander Cível e nada já existente é alterado ou apagado.

## Detalhes técnicos
- Carga via tabela temporária + migration com `session_replication_role = replica` e `app.sem_notificacao`, como nas cargas anteriores; tabela temporária removida ao final.
- Como são todos concluídos, não aparecem como pendentes nos totais; aparecem na agenda com o estilo de concluído.
