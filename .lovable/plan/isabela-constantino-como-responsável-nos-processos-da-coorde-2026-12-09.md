# Isabela Constantino como responsável nos processos da Coordenação Santander Cível

## O que encontrei
- Isabela Constantino é membro da Coordenação Santander Cível.
- A coordenação tem **16.388 processos** como coordenação principal; Isabela já é responsável em **2.061**. Faltam cerca de **14.327**.
- A lista de responsáveis do processo não tem nenhum aviso automático ligado: incluir pessoas ali não envia e-mail, WhatsApp nem alerta no sistema.

## O que será feito
1. Backup dos vínculos atuais de responsáveis desses processos (`backup_isabela_santander_civel_20261209`), para poder desfazer.
2. Incluir Isabela como **Responsável** em todos os processos cuja coordenação principal é a Santander Cível e que ainda não a têm.
3. Onde ela já aparece, mas desativada, reativar o vínculo em vez de duplicar.
4. Não mexer nos outros responsáveis, nas atividades (tarefas, prazos, audiências) nem em processos de outras coordenações.
5. Conferir depois: total de processos com Isabela = 16.388, e nenhum item novo na fila de avisos ligado a essa mudança.

## Sem avisos
- A mudança não passa pela fila de notificações (e-mail/WhatsApp), porque não altera atividades.
- Se alguma regra de aviso for encontrada na hora, ela fica desligada só durante a gravação e é religada no fim.

## Detalhes técnicos
- Tabela `processos_responsaveis` (processo_id, usuario_id `e731382b-ab60-4809-afd2-127446a2ffd8`, coordenacao_id `968631d0-6659-46f1-b45d-899892cb0121`, papel `responsavel`, ativo true).
- Escopo: `processos.coordenacao_id = 968631d0-...`; insert com `NOT EXISTS`, update de `ativo=false` para true.
- Backup com RLS ligada e sem política.

## Fora do escopo
- Os 16.395 processos em que a Santander Cível aparece só como coordenação adicional não entram, a menos que você peça.
