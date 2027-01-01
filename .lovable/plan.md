# Alertas de segurança: detalhamento completo e correção sem parar o sistema

Levantamento de 31/12/2026, 21:20 (Brasília). Nada foi alterado nesta conferência.

## O que são os alertas

São 134 alertas agrupados, que somam 269 pontos (a tela mostra 266; a diferença é de agrupamento). Nenhum é invasão nem defeito: todos dizem a mesma coisa de formas diferentes — **"basta ter uma conta para fazer isto"**, sem conferir perfil, coordenação ou se a conta está ativa.

Situação confirmada hoje:

- 160 contas: 111 ativas, 42 inativas, 9 sem perfil.
- 662 regras de acesso no banco; 94 tabelas têm ao menos uma regra que só exige estar conectado.
- Todas as pastas de arquivos estão fechadas ao público, exceto a de modelos de planilha (intencional).
- Nenhuma tela cria conta sozinha: todas as contas nascem pela Administração ou pelo convite de cliente.

## Detalhamento por grupo

### Grupo A — Qualquer conta pode ALTERAR ou APAGAR (37 tabelas, prioridade máxima)

| Módulo | Tabelas |
|---|---|
| Processos | processos, processos_responsaveis, processos_capturados, subatividades_item, ocorrencias_recorrentes_status |
| Documentos | documentos, judit_anexos |
| Workflows | workflows, workflow_etapas, workflow_etapa_atividades, workflow_etapa_envolvidos, workflow_etapa_responsaveis, workflow_execucoes, workflow_execucao_etapas, checklist_itens |
| Distribuição TST / Benner | dados_benner, dados_benner_responsaveis, partes_processo_benner, materias_benner, classificacao_turmas_tst, remessas_benner, remessas_benner_itens, configuracoes_carga_benner, distribuicoes_tst_arquivada_2026_06 |
| Pautas TST | pautas_tst, pautas_tst_responsaveis |
| DJEN e buscas | djen_diario_index, djen_diario_index_tribunais, djen_diario_publicacoes, execucoes_servidor, parametros_monitoramento_djen, config_deteccao_coordenacao, tarefas_publicacoes_processos, alertas_processos_nao_cadastrados, acompanhamento_especial_divergencias |
| Clientes | clientes_grupos, grupos_clientes |

O verificador também lista neste nível: alertas_audiencias, audiencias_publicacoes (e as duas tabelas irmãs), tarefas_publicacoes, custas_processuais, depositos_recursais, pedidos_processo, intimacoes_detectadas, lembretes_audiencia, documentos_texto_indexado, monitoramentos_eprocesso, workers_djen_vps, publicacoes_djen_global_hash, historico_login, judit_logs.

### Grupo B — Qualquer conta pode INCLUIR registros (cerca de 20 tabelas)

publicacoes_djen, publicacoes_djen_descartadas, publicacoes_djen_execucoes, publicacoes_djen_processos, publicacoes_stf, audiencias_detectadas, auditoria_tarefas, notificacoes, alertas_monitoramento, historico_monitoramento, historico_alertas_enviados, logs_captura_tribunal, distribuicoes_encontradas, djen_diario_index_requests, resumos_monitoramento_djen, tarefas_relacionadas, ritos_processuais, custas_processuais, judit_logs.

Risco: registros falsos em históricos, auditoria e avisos.

### Grupo C — Qualquer conta pode LER tudo (50 tabelas)

- Participantes de atividades: tarefa_responsaveis, tarefa_envolvidos, evento_responsaveis, evento_envolvidos, audiencia_envolvidos, audiencias_advogados, comentarios_eventos, historico_reagendamentos_audiencia, item_cobrancas.
- Configurações: modelos_titulo_coordenacao, assuntos_coordenacao, feriados_coordenacao, responsaveis_fixos_tipo_tarefa, permissoes_situacao_tipo_tarefa, checklist_modelos, config_* (5 tabelas), config_judit_franquia, tipo_monitoramento, situacoes_envio_carga, equipes_tst, classificacao_relatores_tst.
- Acervos e registros de execução: diários (dje_*, dj_estaduais_*), djen_lotes, djen_runs, djen_tribunais_lote, workers_servidor, execucoes_*, publicacoes_djen_servidor (2), jurisprudência (4), buscas_publicacao_resultados.
- Conteúdo do escritório: repositorio_documentos, pecas_geradas, teses_juridicas, pedidos_por_dossie (2), dados_benner_processo_tags, remessas_benner_tags, materias_pedidos_oficiais, auditoria_distribuicao_tst.

Boa parte é leitura compartilhada que o escritório usa de propósito (por exemplo, o cadastro de processo vê todas as coordenações). Aqui o objetivo não é isolar por coordenação, e sim impedir que **cliente ou conta inativa** leia.

### Grupo D — Arquivos (12 regras)

- Baixar arquivos de outras pessoas: documentos_processos, processos-autos, dje-pdfs, dj-estaduais-pdfs, cargas-benner-remessas, avatars.
- Apagar autos de qualquer pessoa: processos-autos.
- Enviar arquivo sem separação por dono: documentos_processos, repositorio_documentos, processos-autos, cargas-benner-remessas.
- Mover arquivo para qualquer lugar da pasta: documentos_processos.

### Grupo E — Rotinas do banco com poderes elevados (3 alertas + 183 rotinas abertas)

- merge_processos_duplicados (crítico): nenhuma tela ou função a chama.
- recuperar_complementos_projuris: usada pela tela de migração Projuris.
- deve_rodar_monitoramento: usada só pelas buscas automáticas.
- No total, 183 rotinas com poderes elevados podem ser chamadas por qualquer conta e 11 até sem login.

## Por que isso importa mesmo com o cadastro fechado

As regras tratam igual um coordenador, um cliente do portal e uma conta desativada. Quem sai do escritório e tem a conta inativada continua, pelas regras, podendo ler e alterar essas tabelas se ainda tiver a senha. E enquanto o cadastro no Supabase estiver ligado, qualquer pessoa de fora cria uma conta e entra nesse mesmo grupo.

## Correção em blocos, sem parar nada

Regra geral de cada bloco: backup das regras atuais, aplicação fora do horário de uso, Teste geral logo depois e comando de volta pronto. Um bloco só começa depois do anterior conferido em dia útil.

### Bloco 0 — Fechar a porta de entrada (depende de você, risco zero)

Desligar "Allow new users to sign up" no Supabase. Confirmei que todas as criações de conta do sistema (Administração, lote, convite de cliente) usam o caminho administrativo, que não depende dessa chave. Só isso já tira o "qualquer pessoa" de todos os 134 alertas.

### Bloco 1 — Conta inativa ou sem perfil deixa de valer (maior ganho, menor risco)

- Criar uma conferência única "é da equipe e está ativo" (perfil interno em user_roles + conta ativa).
- Antes: medir se alguma das 42 inativas e 9 sem perfil entrou nos últimos 60 dias e listar para você decidir.
- Trocar, nas regras dos grupos A, B, C e D, "está conectado" por "é da equipe e está ativo". Para a equipe ativa, nada muda: mesmas telas, mesmas permissões.
- Antes de aplicar em cada tabela, conferir se o portal do cliente a usa; onde usar, manter uma regra própria do cliente restrita aos processos dele.

### Bloco 2 — Rotinas do banco (Grupo E)

- merge_processos_duplicados: retirar o acesso de contas comuns (ninguém usa).
- deve_rodar_monitoramento: deixar só para as rotinas automáticas.
- recuperar_complementos_projuris: manter para a tela, mas exigir coordenador/administrador da coordenação informada.
- As 11 sem login e as demais: fechar em duas fases — primeiro registrar quem chama durante uma semana útil, depois retirar apenas as que ninguém chamou pela tela.

### Bloco 3 — Apagar e alterar por coordenação (Grupo A)

Uma família por vez, nesta ordem: (1) tabelas que nenhuma tela grava (djen_diario_index_tribunais, processos_capturados, distribuicoes_tst_arquivada_2026_06, monitoramentos_eprocesso, publicacoes_djen_global_hash, alertas_audiencias) — passam a aceitar gravação só das rotinas; (2) configurações — só coordenador/assistente da coordenação ou administrador; (3) Workflows; (4) Benner/Pautas TST; (5) Processos e Documentos por último, usando as conferências de acesso que já existem (can_access_processo).

Para cada família: teste automático da regra com três contas fictícias (membro, outra coordenação, cliente) antes de aplicar.

### Bloco 4 — Inclusões (Grupo B)

Históricos, auditoria e avisos: exigir que o autor gravado seja quem está conectado; tabelas alimentadas só por rotinas (publicacoes_stf, resumos_monitoramento_djen, logs_captura_tribunal) deixam de aceitar inclusão pela tela.

### Bloco 5 — Arquivos (Grupo D)

- Baixar e enviar: só equipe ativa (já resolvido pelo Bloco 1) e, em documentos_processos e processos-autos, só quem acessa o processo.
- Apagar autos: só quem enviou, coordenador da coordenação ou administrador.
- avatars e acervo de diários: leitura da equipe é intencional; registrar como aceito.

### Bloco 6 — Fechamento

Nova verificação de segurança; o que restar por escolha do escritório (leitura compartilhada) fica registrado com o motivo, em vez de permanecer como alerta aberto. Teste geral passa a mostrar a contagem de alertas.

## O que não será feito

- Isolar leitura por coordenação onde hoje o escritório compartilha de propósito.
- Duas etapas, CAPTCHA e senha maior (adiados por você).
- Qualquer mudança em dia útil durante o expediente.

## Detalhes técnicos

- Função `public.usuario_interno_ativo()` STABLE SECURITY DEFINER com `search_path` fixo, lendo `profiles.ativo` e `user_roles` (papel diferente de `cliente`), com EXECUTE só para `authenticated`.
- Backup das regras: dump de `pg_policies` e das ACLs de função em `/mnt/documents/.lovable/backup-seguranca-<data>/`, mais migration de volta por bloco.
- Medição de uso: `auth.users.last_sign_in_at` para contas; registro de chamadas de RPC durante a semana útil antes de qualquer REVOKE.
- Regras novas com `TO authenticated` e condição explícita; gravação por rotinas continua via service_role, que não passa por RLS.
- Testes de regra em `supabase/functions` ou `tests/` com contas fictícias, sem tocar em dados reais.
