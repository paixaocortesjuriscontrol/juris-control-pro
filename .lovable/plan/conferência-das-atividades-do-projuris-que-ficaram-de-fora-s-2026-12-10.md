# Conferência das atividades do Projuris que ficaram de fora (Santander Cível)

## O que aconteceu (confirmado no banco)
- A DEFESA do processo 3002771-76.2026.8.06.0055 (TAR.0093222, fatal 15/04/2027) veio na planilha de 13/11 e foi criada no sistema.
- Em 25/11 foram apagadas, com cópia de segurança, as 3.301 tarefas de migrações antigas com data depois de 13/11 (data de corte). Depois, 3.064 delas voltaram ao sistema; 237 continuam fora, e a DEFESA é uma delas.
- No mesmo dia 25/11, a importação do backup do Projuris trouxe a versão antiga dessa mesma atividade (TAR.0093222), ainda com o título DEFESA FICTA, previsão 03/11 e sem prazo fatal. Em 02/12 essa cópia foi cancelada e escondida.
- Resultado: o processo ficou só com HABILITAÇÃO e a audiência, sem a DEFESA, até alguém criar o prazo à mão hoje.

## Quantos casos podem existir
- 237 atividades apagadas continuam fora (60 prazos e 177 tarefas, todas em aberto).
- 188 delas não têm, no mesmo processo, outra atividade em aberto com o mesmo título. 62 dessas vencem de 10/12/2026 em diante.

## O que vou fazer agora
1. Gerar uma planilha de conferência com as 237 atividades que continuam fora: processo, título, tipo, datas (BRT), código TAR, responsáveis e se já existe outra atividade igual em aberto no processo.
2. Incluir uma aba com as cópias antigas do backup (mesmo código TAR) que foram canceladas, como a DEFESA FICTA do print.
3. Salvar nos seus Arquivos. Nada é alterado no sistema; a devolução só depois da conferência da equipe.

## Detalhes técnicos
- Fonte: `bkp_tarefas_pos_corte_20261125` mais `_resp`, `_env` e `_com`, linhas ausentes em `tarefas`; só leitura.
- Critério de "substituta": mesmo `processo_id` e mesmo título (sem diferença de maiúsculas e espaços), com situação diferente de cancelado.
- Sem mudança na tela, sem precisar publicar.
