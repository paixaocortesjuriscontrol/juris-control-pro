# Devolver as atividades do Projuris que ficaram de fora (Santander Cível)

## O que aconteceu (confirmado no banco)
- A DEFESA do processo 3002771-76.2026.8.06.0055 (TAR.0093222, fatal 15/04/2027) veio na planilha de 13/11 e foi criada no sistema.
- Em 25/11 foram apagadas, com cópia de segurança, as 3.301 tarefas de migrações antigas com data depois de 13/11 (data de corte). Depois, 3.064 delas voltaram ao sistema; 237 continuam fora, e a DEFESA é uma delas.
- No mesmo dia 25/11, a importação do backup do Projuris trouxe a versão antiga dessa mesma atividade (TAR.0093222), ainda com o título DEFESA FICTA, previsão 03/11 e sem prazo fatal. Em 02/12 essa cópia foi cancelada e escondida.
- Resultado: o processo ficou só com HABILITAÇÃO e a audiência, sem a DEFESA, até alguém criar o prazo à mão hoje.

## Quantos casos podem existir
- 237 atividades apagadas continuam fora (60 prazos e 177 tarefas, todas em aberto).
- 188 delas não têm, no mesmo processo, outra atividade em aberto com o mesmo título. 62 dessas vencem de 10/12/2026 em diante.

## O que vou fazer
1. Gerar uma planilha para a equipe conferir as 237, com processo, título, datas, código TAR e se já existe substituta. Ela vai para os seus Arquivos.
2. Devolver ao sistema as 188 sem substituta, com os mesmos dados, responsáveis e envolvidos da cópia de 25/11. Antes, guardar uma cópia de segurança do estado atual.
3. Não mexer nas 49 que já têm uma atividade igual em aberto, para não duplicar. Elas ficam marcadas na planilha.
4. Para cada atividade devolvida, cancelar a cópia antiga do backup com o mesmo código TAR (como a DEFESA FICTA) só se ela ainda estiver em aberto. As já canceladas ficam como estão.
5. Conferir no fim que a DEFESA do processo do print não fica duplicada: já existe o prazo criado hoje, então ela entra na lista das 49 e não é devolvida.

## Detalhes técnicos
- Fonte: `bkp_tarefas_pos_corte_20261125` mais `_resp`, `_env` e `_com`; reinserção com o mesmo `id`, só para as linhas ausentes em `tarefas`.
- Critério de "substituta": mesmo `processo_id` e mesmo título (sem diferença de maiúsculas e espaços), com situação diferente de cancelado.
- Backup novo: `backup_restauracao_pos_corte_20261210`.
- As notificações automáticas ficam desligadas durante a devolução, para não disparar centenas de avisos.
- Sem mudança na tela, sem precisar publicar.
