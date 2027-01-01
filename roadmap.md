# Roadmap

## Kanban em páginas de 50
- [x] Paginação independente por coluna, totais completos e detalhes só das páginas exibidas
- [x] Painel não duplica a consulta geral de workflows fora do Calendário; publicação mantida para ordenar e filtrar
- [x] 13 testes passaram; navegador conferiu 3.434 concluídos, navegação por 69 páginas, detalhes dos visíveis, filtros, clique e celular com dados simulados
- [x] Cenário integrado do Painel conferiu Kanban, abertura da ficha de parcela, Calendário, Lista e busca com respostas simuladas
- [ ] Conferência com login real da equipe: depende de sessão disponível

## Preferências nos lembretes de audiência
- [x] Filtrar destinatários por WhatsApp, coordenação e janela de Brasília antes de enviar
- [x] Distinguir bloqueio esperado de falha no Teste geral
- [x] 24 testes da rotina e 9 dos lembretes personalizados passaram; função publicada sem envio manual
- [x] Revisão independente: corrigidas janelas que atravessam meia-noite, com dois testes adicionais

## Plano de segurança (31/12/2026) — nada pode parar de funcionar
- [x] Contas jm@mail.com e jaca@paladium.com (criadas pela tela aberta em 21/12) desativadas e sem perfil; registro em `/mnt/documents/.lovable/backup-seguranca-20261231/`
- [x] Etapa 1: "Criar conta" retirada da tela de entrada; criação pela Administração via rotina que confere administrador; conta nova nasce sem perfil; só administrador ativa/desativa conta (trava testada no banco); rotina antiga `cadastrar-equipe` (senha fixa, sem conferência) removida; versão 10.5.102
- [x] Conta nova nasce desativada e sem perfil (31/12 20:33 BRT, após a 10.5.102 publicada)
- [ ] Usuário: desligar "Allow new users to sign up" no Supabase
- [ ] Usuário: excluir/banir as duas contas no Supabase (sessões abertas continuam válidas) e trocar a senha de quem ainda usa a senha inicial padrão da carga da equipe
- [x] Etapa 5 (parte): proteção ligada nas duas tabelas de backup, leitura só por administrador
- [x] Etapa 2: `documentos_processos` e `equipe` privadas (31/12 20:31 BRT); 2 endereços públicos antigos convertidos, backup guardado; `projuris_planilhas` segue pública (modelos)
- [ ] Etapa 2: reescrever regras das pastas (processos-autos, dje-pdfs, dj-estaduais-pdfs, avatars) medindo o uso antes
- [ ] Etapa 3: rotinas do servidor em duas fases (registrar chamadas sem identificação; recusar só depois de dias úteis sem chamada legítima)
- [ ] Etapa 4: regras das tabelas por blocos, fora do horário de uso, com volta pronta
- [ ] Etapa 5: fechar 10 funções a quem não está logado (medir antes), corrigir as duas que montam comandos, lista das tabelas de backup para decisão
- [x] Botão "Teste geral" na Administração (10.5.104): rotina `teste-geral-sistema` só leitura, regras em `src/lib/testeGeral.ts`; caminho com login de administrador ainda não exercitado
- [ ] Usuário: roteiro de 5 minutos com login (abrir/anexar documento, anexo de tarefa, anexo Judit, criar usuário de teste, portal do cliente)
- [ ] Conferir buscas de segunda 04/01/2027 (07:00 e 10:00): DJEN Servidor, Kurier, DEJT/Pautas, comparação, e-mails
- [x] Lembretes de audiência por WhatsApp (31/12 21:00 BRT): rotina lê só o que está na hora, trava de 30 min de atraso, reserva antes de enviar; 2.970 encerrados sem envio (enviado_em nulo), 2.919 válidos intactos, 0 mensagens enviadas
- [ ] Conferir o primeiro envio real de lembrete em 14/01/2027 às 14:00 BRT (mostra se o WhatsApp/Z-API está conectado)
- [ ] 3 testes antigos em `tests/` falham (AudienciaFormSimplificado salvar/ler ×2, workflowProcessoNumero) — sem relação com segurança
- Fora desta rodada por decisão do usuário: verificação em duas etapas, CAPTCHA, senha maior, passkeys

## Testar Kurier pela Hostinger (31/12/2026)
- [x] Teste autenticado do proxy existente: recusou o destino Kurier com `forbidden_host`; permite apenas `comunicaapi.pje.jus.br`, portanto não chegou ao Kurier
- [x] Teste direto sem credenciais na VPS: HTTP 401 com `www-authenticate: Basic` — a Cloudflare deixou passar e chegou à autenticação do Kurier
- [x] Função temporária `kurier-credencial-teste` (exige a service role key já presente na VPS) para buscar a credencial do sistema sem digitação
- [x] Consulta autenticada pela Hostinger em 31/12/2026 às 10:50 BRT: HTTP 200, JSON e 2 bytes (resposta vazia), com o login informado manualmente no terminal
- [x] Função temporária `kurier-credencial-teste` removida do código e do Supabase após o teste
- [x] Decisão do usuário: direcionar consulta, teste, quantidade e confirmação do Kurier pela Hostinger, mantendo logins e gravações
- [x] Proxy `/kurier` separado do DJEN, com token do pool e destinos limitados à API oficial; quatro funções integradas e três testes passando
- [x] Proxy instalado na Hostinger (porta 8092) e rota `/kurier` ativada no Caddy; health externo confirma `kurier-proxy` e o DJEN segue normal
- [x] Alinhar o token do serviço `kurier-proxy` com o token gravado em `djen_proxy_pool` (comando enviado); depende de execução no terminal da VPS
- [x] Testar uma credencial pela tela e conferir a próxima execução sem confirmar recebimento de publicações no teste
- [x] Rota `/kurier` ativada no Caddy (é ele que atende 80/443 na VPS; Traefik parado) e token do serviço igualado ao do banco
- [x] Execução automática de 31/12/2026 às 11:10 BRT concluída pela Hostinger: 11 logins sem erro, 57 recebidas, 65 novas, 57 confirmadas
- [x] Recusa da própria VPS (sem `x-kurier-via`) deixa de ser registrada como login recusado pelo Kurier; 4 testes
- [ ] Conferir se sobrou fila de 29–31/12 no Kurier após a execução das 16:00 (vários logins vieram no limite de 5 por chamada)

## Tela Documentos travando (30/12/2026)
- [x] Causa: a tela lia os 44.104 documentos de uma vez, sem índice por data
- [x] Lista em páginas de 50, busca e tipo no banco, totais em consulta separada; pasta lê só os seus documentos
- [x] Índices por data de cadastro, processo e pasta (nenhum dado ou regra de acesso alterado)
- [x] Filtro Tipo corrigido: PDF, Word, Excel, Imagem, Sem tipo e Outros conforme os valores realmente gravados; 6 testes e conferência na tela com dados simulados; versão 10.5.101
- [ ] Conferência com login real após publicar; a sessão autenticada não está disponível daqui

## Menu lateral por blocos de cor (30/12/2026)
- [x] Blocos amarelo, branco, azul, verde, roxo e Administração conforme a lista enviada, em ordem alfabética dentro de cada um
- [x] Regras de visibilidade preservadas (itens continuam nas mesmas listas; só a ordem e a cor mudam); teste da ordem completa e de menu parcial
- [x] Versão 10.5.100 e manuais
- [ ] Conferência visual com login real após publicar; a sessão autenticada não está disponível daqui

## Migração Maciel para a Coordenação Dra. Isabela Ribeiro (30/12/2026)
- [x] Conferir a planilha: 190 processos, 180 novos, 2 já na Dra. Isabela e 8 em outras coordenações
- [x] Definir clientes: Protege 120, PROAIR 25, SEG 15, PROSESP 28 e Marcelo Baptista de Oliveira 2
- [x] Criar leitor da aba Arquivo Ativos Projuris, com campos novos nas observações e datas em DD/MM/AAAA
- [x] Adaptar o envio em lote para clientes novos/vinculados, Isabela + Gisele responsáveis e compartilhamento sem alterar a coordenação de origem
- [x] Testes do leitor e teste de tela com a planilha real: 180 criados, 2 atualizados, 8 compartilhados e 380 vínculos de responsáveis simulados
- [x] Backup dos 10 processos existentes salvo em `/mnt/documents/.lovable/backup-migracao-maciel-20261230/`
- [ ] Executar a carga real: a sessão autenticada do Supabase externo não está disponível; depende de execução pela tela ou de decisão do usuário sobre outra forma de gravação

## Seletores do novo parcelamento (29/12/2026)
- [x] Processos em lista suspensa com busca, filtro por coordenação, seleção múltipla e etiquetas dos selecionados
- [x] Responsáveis/envolvidos no seletor suspenso compartilhado, com pessoas fixas protegidas e validação obrigatória preservada
- [x] Gravação simulada conferiu os mesmos IDs de processos e participantes; edição e processo pré-selecionado testados no navegador
- [x] Versão 10.5.98, manual e teste de regressão; nenhum dado ou esquema do Supabase alterado
- [ ] Conferência com login real após publicar; a sessão autenticada do Supabase externo não está disponível daqui

## Conferência completa Kurier × Teste (28/12/2026)
- [x] 104 sem correspondência conferidos um a um: 39 fora do DJEN, 11 ruído HEINZ (advogado homônimo), 35 sem o termo na publicação, 16 perdas por nome só em advogado/parte e 3 com termo no texto
- [x] 19 aproximados com texto comparado: 15 confirmados, 4 não confirmados
- [x] 506 registros da Teste sem ID no Kurier listados: 223 com o mesmo processo no Kurier, 209 editais TJPI, 74 exclusivas
- [x] Planilha de conferência com seis abas entregue; totais fecham em 3.947
- [ ] Decisão do usuário: busca Geral consultar também por advogado e por parte (exige atualizar o motor do servidor); nada alterado

## Nova comparação Kurier × Teste (28/12/2026)
- [x] Conferir planilha v2, termos ativos e falhas restritas aos monitoramentos da Teste; totais globais não representam a Teste
- [x] Enfileirar três buscas restritas à Teste para as sete pendências de 18, 21 e 24/12
- [x] Cruzar os dois blocos: A com 3.947 registros por termo/ID Kurier, 3.824 IDs exatos, 19 candidatos e 104 sem correspondência; B com 14 Kurier, 13 IDs exatos e 92 Teste
- [x] Estudo entregue em planilha de 11 abas; 117 fórmulas sem erros, totais conferidos e apresentação visual das abas revisada. Teste sem Kurier é agregado; 283 registros individuais e relevância jurídica aguardam conferência da equipe
- [x] Três buscas concluídas em 28/12 às 16:02:37, 16:14:11 e 16:17:34 BRT, sem novas publicações e com zero unidades não coletadas; corte preservado

## Substituído nas planilhas (28/12/2026)
- [x] Conferir dados e exportações: nome disponível, mas ausente nas planilhas
- [x] Complementar partes nas planilhas do Painel, modo Lista e fichas
- [x] Sete testes da regra, duas conferências no navegador com dados simulados e download real; compilação sem erros; versão 10.5.92
- [x] Planilha dos 28 processos com nome faltante conferida e entregue
- [ ] Conferência com login da Gisele após publicar: sessão real indisponível daqui


## Salvar direto e atualizar a agenda (23/12/2026)
- [x] Salvar datas no primeiro clique e manter aviso de fechamento sem salvar
- [x] Renovar agenda aberta e revalidar o Painel ao voltar à janela
- [x] 14 testes e verificações de Prazo, Tarefa e Ata no navegador com dados simulados; versão 10.5.91. Consulta da agenda aberta testada; calendário completo e foco entre abas com conta real não conferidos.
- [x] Planilha de conferência dos 18 processos (atividade de referência e ressalvas)
- [ ] Verificação com login da Giovanna: depende de acesso real e publicação

## Datas indo de 24/12 para 28/12 — Santander Cível (23/12/2026)
- [x] Reproduzir a troca de limite e fatal para 24/12 na ficha (inclusive às 22h30): a ficha envia 24/12; Salvar sozinho não grava sem Confirmar e salvar
- [x] Ficha de prazo e tarefa: aviso ao fechar com datas não confirmadas e aviso de sucesso com as datas gravadas
- [x] Remanejamento em lote: conferência de/para, destaque do alterado no dia, regras limpas após aplicar e Desfazer este remanejamento
- [x] Visão do processo ordenada pela data limite; planilha de conferência entregue; versão 10.5.90; 14 testes e 10 verificações na tela com dados simulados
- [ ] Conferir com a conta real após publicar; usuário confirmou a visão Escritório (acesso autenticado indisponível daqui)
- [ ] Manuais da versão 10.5.90 não atualizados

## Busca Geral somente na Coordenação Teste (23/12/2026)
- [x] Conferir 14 termos ativos e guardar configurações originais
- [x] Alterar somente os 14 ativos para Geral e conferir isolamento
- [x] Reexecutar 17, 18 e 21/12/2026: três buscas concluídas em 23/12; falhas dos TRTs restritas à Teste resolvidas
- [x] Comparação preliminar entregue em 23/12; nova rodada detalhada em andamento no pedido de 28/12

## Lista do Painel: dia primeiro (23/12/2026)
- [x] Dia lido direto em qualquer Mostrar por, sem esperar o mês
- [x] Linhas prontas não ficam escondidas pelos vencidos anteriores; aviso Buscando… e lote em espera
- [x] Versão 10.5.88, manuais e testes da regra

## Defesas na exportação (23/12/2026)
- [x] Opção Defesas no painel lateral e filtro de prazos marcados, sem duplicar registros
- [x] Conferência independente usa a mesma marcação, inclusive na inclusão de itens pela data fatal
- [x] 28 testes e três downloads simulados conferidos, compilação sem erros da versão 10.5.87

## Vários lembretes personalizados (23/12/2026)
- [x] Lista persistente com validação e compatibilidade com lembrete antigo
- [x] Adicionar, editar, remover e conferir a data de cada aviso na ficha
- [x] Envio de cada aviso com proteção contra duplicidade
- [x] 21 testes, cinco verificações no navegador com dados simulados, revisão sem achados graves, função publicada e manuais da versão 10.5.86
- [ ] Conferir entrega com conta real e canais da equipe; acesso autenticado externo indisponível daqui

## Defesa e erro ao iniciar workflow
- [x] Normalizar unidade inversa legada para úteis sem alterar modelos gravados; remover opção incompatível das etapas de prazo/tarefa
- [x] Marcação de defesa abaixo do título nas etapas e na conferência, preservada na materialização futura
- [x] 21 testes e quatro verificações no navegador com respostas simuladas passaram; compilação sem erros
- [ ] Conferir início com conta real da equipe (acesso autenticado indisponível daqui)

## Marcação de defesa ao digitar o título
- [x] Palavra inteira defesa marca Sim durante a digitação, preservando a escolha manual e sem reclassificar registros ao abrir
- [x] Seis testes e nove verificações no navegador com dados simulados passaram; compilação sem erros

## Marcar prazo como Defesa (22/12/2026)
- [x] Marcação Sim/Não persistente no prazo, sem mudar tipo, datas ou vínculos
- [x] Aba e contador Defesas ao lado de Atas, respeitando filtros e sem duplicação
- [x] 17 testes e sete verificações no navegador com dados simulados; revisão independente sem achados graves; versão 10.5.85 e manuais
- [ ] Conferir criação e edição com conta real após publicar; Supabase externo não permite sessão autenticada daqui

## Workflows vinculados à audiência (22/12/2026)
- [x] Vínculo com validação por coordenação, permissões e histórico; iniciar novo ou vincular existente em painel lateral direito
- [x] Etapas na ficha, na aba Workflow e audiência vinculada na tela de Workflows; versão 10.5.79 e manuais
- [ ] Conferir início e vínculo com conta real após publicar; sessão autenticada do Supabase externo indisponível daqui

## Prazos na ficha lateral da audiência
- [x] Seção logo após o título, com seleção, criação e abertura dos prazos à direita; aviso de salvamento na audiência
- [x] Dois prazos antes da data, seleção/cancelamento e criação à direita conferidos com dados simulados; oito testes existentes passaram
- [ ] Conferir salvamento com conta real após publicar; sessão do Supabase externo não disponível daqui

## Vários prazos por audiência
- [x] Relação persistente com validação, permissões e auditoria
- [x] Seleção/criação no painel direito e fichas nos dois sentidos
- [x] Testes de regras e conferência simulada; versão 10.5.76 e manual
- [ ] Conferir criação/vinculação com conta real após publicar; sessão autenticada do Supabase externo indisponível daqui

## Lista do Painel: Mostrar por mais rápido (21/12/2026)
- [x] Descoberta dos dias restrita à coordenação escolhida e ao Sem processo; dias do mês aberto vêm do que já está carregado; demais dias lidos em períodos curtos, três por vez
- [x] Aviso "Buscando" no lugar da frase de lista vazia; versão 10.5.74 e manuais
- [ ] Medir o tempo real com login após a publicação da 10.5.74; o acesso autenticado não está disponível daqui

## Comentários do Calendário em duas etapas (21/12/2026)
- [x] Sem filtro, o Calendário consulta somente os cinco itens visíveis por dia; eventos repetidos em vários dias entram uma única vez
- [x] Painel lateral do dia mantém a consulta de todos os itens; filtro Com/Sem continua completo e aguarda o resumo
- [x] Onze testes passaram e a compilação está sem erros; versão 10.5.73 e manuais atualizados
- [ ] Conferir as visões com login e medir as chamadas após a publicação da 10.5.73; o acesso autenticado não está disponível daqui

## Consulta de comentários sem duplicidade (21/12/2026)
- [x] Painel consulta todos os comentários só no Calendário ou quando o filtro Com/Sem está ativo; Lista, Kanban e Equipe usam suas consultas próprias
- [x] Filtro Com/Sem aguarda o resumo inicial em vez de interpretar dados ausentes como ausência de comentário; sete testes passaram e a compilação está sem erros
- [ ] Conferir as visões com login e medir as chamadas após a publicação da 10.5.72; o acesso autenticado não está disponível daqui

## Desfazer último lote (21/12/2026)
- [x] Botão e atalho no aviso; volta à situação anterior sem passar por cima de alterações posteriores; último lote por pessoa, mesmo navegador, 24 horas
- [x] Conferências do lote e Ações em lote da Central de Delegação em painel lateral direito sobreposto
- [ ] Conferir as telas com login. Não é possível daqui; aguarda a publicação da 10.5.71.

## Concluir em lote mais seguro (21/12/2026)
- [x] Confirmação com a lista, só itens em aberto, marcações limpas quando a Lista muda, item sem permissão não derruba o lote (Lista do Painel, Minha Agenda, Central de Delegação)
- [x] Protocolados/Baixados aplica sempre as duas situações e desliga junto com o filtro
- [x] Busca por número completo traz atividades sem processo que têm o número no texto
- [ ] Conferir as telas com login. Não é possível daqui; aguarda a publicação da 10.5.69 e o uso pela Jéssica.

## Todas na Lista do Painel (21/12/2026)
- [x] Reunir limite, fatal, data-base e cadastro no dia escolhido, sem duplicar registros e preservando os filtros
- [x] Conferir testes, aplicativo, versão e manuais — 18 testes passaram, compilação sem erros, versão 10.5.68 e manuais gerados; a Lista com login não pôde ser conferida porque o acesso autenticado não está disponível neste projeto

## Resumo com IA sem repetir a movimentação (21/12/2026)
- [x] Evitar paráfrases de andamentos curtos e aceitar categoria sem resumo como processamento concluído
- [x] Aplicar a apresentação sem duplicação no WhatsApp, e-mail e ficha, inclusive nos resumos já gravados
- [x] Testar os dois exemplos reais, atualizar manuais/versão e implantar a função — 41 testes da função e 11 da tela passaram; versão 10.5.66, sem consulta paga

## Recursos equivalentes ao Argos e ao Dutch (18/12/2026)
- [x] Etapa 1: resumo das movimentações com IA por coordenação (Todos os processos / Escolha em cada processo) e por processo, regra garantida no banco
- [x] Etapa 1: classificação por regras + resumo por IA gravados no evento, exibidos na ficha e no aviso consolidado; falha da IA deixa o resumo pendente (13 testes)
- [x] Etapa 1: Saneamento da carteira em painel lateral, com confirmação de custo, lotes de 4 e relatório da rodada
- [ ] Etapa 1: conferir o primeiro resumo real (IA de verdade) e as telas com login; não foi possível testar daqui. Aguarda a publicação da 10.5.63 e uma coordenação ligar a opção.
- [ ] Etapa 1: revisão de uma amostra de resumos pela equipe antes de ampliar o uso. Aguarda a equipe.
- [ ] Etapa 2: análise de litigância em petições (tela central, verificações de CPF, procuração, endereço, advogado recorrente, instruções ocultas, pontuação e revisão). Próxima etapa do plano aprovado.

## Economia de consultas no Acompanhamento Especial (17/12/2026)
- [x] Regra: diária por 5 dias úteis após movimentação ou marcação; depois a cada 2 dias úteis (18 testes da fila)
- [x] Aviso de atrasados passa de 2 para 4 dias úteis; rodada registra quantos parados foram pulados
- [x] Ficha avisa o ritmo espaçado; Consumo Judit mostra consultas contra a franquia de 14.285 e separa as sem dados
- [x] Consulta dobrada às 10h00, 14h00 e 18h00: rodada de continuação saiu dos minutos 00 e a rotina ganhou trava de uma rodada automática por vez (20 testes da fila)
- [ ] Conferir as rodadas das 18h00 de 17/12/2026 e das 10h00 de 18/12/2026: uma só rodada e nenhum processo consultado duas vezes no mesmo minuto. Aguarda os horários.
- [ ] Depois de 5 dias úteis (a partir de 28/12/2026): comparar consultas reais com a previsão de cerca de 400 por dia útil e listar movimentações que chegaram com atraso. Aguarda os dias passarem.
- [ ] Conferir com o extrato da Judit quais tentativas "sem dados" de dezembro foram cobradas. Aguarda o extrato do escritório.

## Busca DJEN Termos pela ficha do processo (17/12/2026)
- [x] Indicador e painel lateral para cadastrar busca por processo (coordenação e tribunais), sem repetir (5 testes)
- [x] Aba Pub. DJEN mostra também as publicações das buscas por processo
- [x] Menu Anexos abaixo de Andamentos, mantendo a aba em Análise Judit

## Fila do Acompanhamento Especial (17/12/2026)

- [x] Uma consulta por período; "sem dados" uma vez por dia; falha passageira até 3 vezes; fila por espera (9 testes).
- [x] Aviso diário (18h) de processos sem verificação (prazo alterado para 4 dias úteis na economia de consultas).
- [ ] Depois da primeira passagem completa pelos 669 processos: planilha das movimentações do período parado (desde 26/11/2026) e lista dos processos sem dados na Judit. Aguarda a fila terminar a passagem.

## Tipo de processo ao criar atividades (17/12/2026)
- [x] Criar regra compartilhada para Judicial, Administrativo e Outro, com testes
- [x] Aplicar o seletor em Tarefa/Ata, Prazo, Evento, Audiência e `/nova-tarefa`, sem alterar o banco
- [x] Verificar busca, vínculo e preservação do número em computador e celular; atualizar manuais e versão 10.5.59 — 6 testes e 9 verificações com respostas simuladas passaram, sem gravação real

## Jurisprudência TST e demais tribunais (16/12/2026)
- [x] Migrar a IA da Jurisprudência TST para a API Gemini do escritório, sem gpt-4o-mini
- [x] Criar armazenamento seguro e integração própria para os demais tribunais
- [x] Integrar pesquisa e íntegra oficiais do STF, TRF4 e TRF2, com filtros, paginação e cache por tribunal
- [x] Criar a tela separada com IA, histórico, Word, planilha e vínculo aos processos
- [x] Testar regras e regressão do TST: 27 testes das funções e 9 da tela; consultas reais de STF, TRF4 e TRF2; 12 verificações visuais, inclusive troca de conta sem vazamento do histórico; caminhos autenticados reais não verificados
- [x] Corrigir revisão independente: histórico por conta no TST e demais tribunais, citações STF conferidas e metadados dos TRFs preservados no cache da IA
- [x] Verificar demais fontes oficiais: STJ, TSE, STM e JT bloquearam o acesso; TRF3 respondeu Access Denied; TRFs 1, 5 e 6 não resolveram os endereços; CJF excedeu o tempo; STJ dados abertos não oferecem pesquisa por decisão

## STJ por dados abertos e demais tribunais pela VPS (16/12/2026)
- [x] Criar acervo STJ indexado e controle de importação retomável, sem duplicar documentos
- [ ] Importar publicações oficiais desde 16/12/2025 e manter atualização diária acumulativa — carga anual em andamento em lotes de 1.000 arquivos, com continuação automática confirmada; rotina diária às 06h34 BRT já agendada
- [x] Integrar STJ à pesquisa, íntegra, IA, exportações e vínculos da tela de demais tribunais
- [ ] Testar carga, pesquisa, íntegra, citações, permissões e regressões dos tribunais já integrados — 31 testes das funções, 10 da tela e 5 verificações visuais passaram; chave pública de importação confirmada como recusada; falta concluir a carga e a conferência com conta real
- [ ] Avaliar TSE, JT, CJF, TRF3, TRF1, TRF5, TRF6 e STM pela VPS após receber a saída do teste de conectividade

## Pedidos da Isabela (Santander Cível)

## "N/D" fora do banco de dados (09/12/2026)
- [x] Retificar Distribuição: linha com "N/D" no Centralizador não entra no banco de dados
- [x] Mostrar na tela quantas linhas ficaram de fora por causa do "N/D"
- [x] "N/D" em qualquer coluna nunca é gravado como valor (dossiê, equipe, advogado, centralizador, pedidos)
- [x] Base PCA: "N/D" no processo fica fora da leitura; "N/D" no dossiê deixa a linha sem dossiê
- [x] Oito testes aprovados; gravação real não conferida com conta da equipe

## Cores dos modelos na agenda (03/12/2026)
- [x] Mostrar a cor definida pela equipe também em itens antigos sem vínculo, usando modelo único de mesmo título, tipo e coordenação
- [x] Manter sem faixa colorida quando não houver modelo, houver ambiguidade ou o modelo não tiver cor
- [x] Aplicar a mesma regra no Painel e no calendário/lista diária de Minhas Responsabilidades, com testes e conferência visual
- [x] Nove testes aprovados e compilação sem erros; dia 21/12 simulado confirmou rosa nos dois prazos de Leitura de Sentença e faixa neutra sem modelo, sem erros no navegador; sessão real indisponível no Supabase externo

## Assuntos em área própria (02/12/2026)
- [x] Criar menu e tela próprios para Assuntos, sem exigir acesso à área de Coordenações
- [x] Liberar administradores, coordenadores e assistentes coordenadores, limitados às próprias coordenações
- [x] Fazer a lista e o painel lateral usarem toda a altura disponível, sem rolagem interna fixa de 400 px
- [x] Dez testes aprovados, compilação sem erros e abertura direta conferida com perfil simulado de assistente coordenador em 1974/390 px; listas com 575/268 px úteis, busca funcionando e sem estouro lateral; gravação real não testada no Supabase externo

## Ficha ampla nas tarefas de Processos e Casos
- [x] Abrir tarefas e prazos no painel amplo sobreposto à direita, igual ao Painel de Controle
- [x] Manter a lista do processo ao fundo e invalidar as listas de processo/agenda após salvar
- [x] Clique, abas e fechamento conferidos com dados simulados em 1974/390 px (1180 px de largura no computador); quatro testes aprovados; acesso autenticado e salvamento real indisponíveis no Supabase externo

## Etapas completas de workflows nas tarefas
- [x] Exibir etapas cumpridas, atuais e futuras nas listas e fichas, incluindo Processos e Casos
- [x] Reutilizar leituras em lotes sem retomar fluxos nem criar atividades ao abrir as telas
- [x] Sete testes aprovados; apresentação conferida em 320/390/1974 px e 30 tarefas simuladas carregadas em quatro consultas, com situações atualizadas; conferência autenticada indisponível no Supabase externo

## Feriados por período (02/12/2026)
- [x] Incluir cadastro por data inicial/final, preservando os dias únicos e as permissões existentes
- [x] Conferir intervalo completo e contagem com dados simulados: 30 dias, 28 novos e duas pontas preservadas; prazo avança para 20/01/2027
- [x] Seis testes aprovados; tela conferida em 320/390 px e computador, sem sessão para cadastro real

## Ficha do Painel no celular (01/12/2026)
- [x] Corrigir deslocamento lateral e título; ficha preenchida com dados simulados conferida em 320/390 px e computador, inclusive foco nos campos; sem sessão para atividade real
- [x] Manter somente título e fechar fixos, com abas e informações na rolagem
- [x] Ajustar largura das abas e botões na ficha móvel sem alterar dados
- [x] Conferir ficha isolada em 320/390 px e computador: título fixo, abas roláveis, sem excesso de largura; atividade real não testada por falta de sessão

## Cartões do Painel e versão (30/11/2026)
- [x] Cartões contam o que aparece na lista, com quantidade em aberto por tipo
- [x] No modo Lista, cartões contam só os itens do dia exibido; nas outras visões, o mês
- [x] Menu atualizado para v10.5.1

## Painel Judit e versão (27/11/2026)
- [x] Mostrar total, cobradas e custo por coordenação atual do processo, com linha separada para processos não cadastrados
- [x] Atualizar o menu para v10.5.0; 2 testes e compilação aprovados (conferência autenticada indisponível no Supabase externo)

## Relatórios da Auditoria (25/11/2026)
- [x] Reduzir a consulta do Excel/PDF e mostrar progresso real por etapa
- [x] Preencher o número do processo pelo `processo_id` no Excel e no PDF
- [x] Traduzir IDs em valores anteriores/novos e validar o PDF gerado
- [x] Testar 13 regras, arquivos gerados e compilação; clique autenticado indisponível no Supabase externo


## Observação do advogado no processo e na Análise DJEN (24/11/2026)
- [x] Disponibilizar a observação do advogado na visão geral de Processos e Casos
- [x] Exibir e editar a mesma observação no painel lateral direito da lista, antes da ficha completa
- [x] Abrir edição da mesma observação em painel lateral na Análise DJEN para processos cadastrados
- [x] Salvar somente o campo da observação, sem alterar publicação ou leitura
- [x] Testar a regra e verificar a compilação

- [x] 3 — relatório/correção de tipo, subtipo e título (Agenda Futura, código TAR.)
- [x] 1/4 — datas passadas: criação bloqueia; importações avisam no fim
- [x] 5 — diário marcado como lido só depois de salvar (botões manuais mantidos)
- [x] 6 — workflow: responsáveis, envolvidos e campos por etapa ao iniciar
- [x] 2a — data base visível em tarefa/prazo/ata + prevista/fatal automáticas
  - prazo ganhou o campo "Data base" editável (antes só interno, vindo da publicação)
  - prevista e fatal calculadas em dias úteis com os feriados da coordenação
  - sem prazo cadastrado: prevista e fatal = a própria data base
  - fatal do modelo tem prioridade; as duas continuam editáveis
  - testes em src/lib/datasBase.test.ts (8)
- [x] 2b — reorganizar a janela no padrão enviado (quadro do processo, abas, subatividade)
  - tarefa/ata: quadro do processo primeiro (tipo, coordenação, processo + resumo expansível),
    depois prioridade, título, base, prevista/fatal com hora, local, pessoas, observações,
    anexos, abas, alertas e recorrência
  - prazo: processo, título, base, prazo+data limite, fatal, pessoas, observações, abas,
    alertas e recorrência
  - subatividade já existe na aba "Atividades" (data, responsável, situação, observação)
- [ ] 7 — cores das situações (adiado pelo usuário: não mexer agora)

## Responsável ou envolvido obrigatório (23/11/2026)
- [x] Exigir pelo menos um responsável ou envolvido em tarefa, prazo, ata, evento, audiência e parcelamento
- [x] Aplicar a validação também em workflows e importações, sem preencher pessoas automaticamente
- [x] Impedir que uma edição remova a última pessoa vinculada
- [x] Gerar planilha das atividades antigas sem ninguém para correção manual, sem alterar esses registros
- [x] Testar a regra e verificar a compilação

## Eventos não visíveis para envolvidos (pedido de 24/11/2026)
- [x] Conferir os vínculos das quatro pessoas e a regra de acesso dos eventos
- [x] Verificar o acesso no Painel de Controle, Minhas Responsabilidades, Minha Agenda, busca global, ficha do processo e avisos automáticos
- [x] Corrigir somente a regra de acesso comprovada para eventos da mesma coordenação, sem alterar perfis ou coordenações indevidamente
  - `can_access_evento` agora reconhece responsáveis e envolvidos, além dos participantes antigos
  - 136 vínculos sem coordenador geral foram verificados: 136 liberados e 0 ainda bloqueados
  - as quatro pessoas ficaram com 0 eventos vinculados bloqueados; evento sem vínculo continua negado
  - 30 testes das agendas passaram; compilação do preview OK

## Acompanhamento Especial — avisos (pedido de 18/11/2026)
- [x] Lista "Quem recebe os avisos" chega marcada: coordenadores por padrão e as pessoas já escolhidas
- [x] Coordenador pode ser desmarcado para deixar de receber (campo `coordenadores_excluidos_ids`)

## Análise DJEN — Salvar e fechar sem leitura (24/11/2026)
- [x] Ler os caminhos dos botões na Análise DJEN: tarefa/ata, prazo, evento e audiência (cabeçalho e rodapé)
- [x] Corrigir a intenção de leitura que permanecia após validação/erro ao trocar de Salvar e ler para Salvar e fechar
- [x] Conferir os wrappers, os vínculos à publicação e os triggers das atividades/junções: não registram leitura automaticamente nesse fluxo
- [x] Conferir a cópia no processo e a resolução de publicações: cópia preserva a leitura da origem; resolução de legado cria cópia já lida, comportamento histórico fora do botão solicitado, não alterado
- [x] Rodar os 14 testes de salvamento e conferir compilação sem erros
- [x] Preservar publicações já lidas, configurações e permissões; acesso logado indisponível para verificar a tela com dados reais

## Minhas Responsabilidades — ficha ampliada do calendário (18/11/2026)
- [x] Painel largo exclusivo do clique no calendário, sem alterar o Painel de Controle
- [x] Abas Atividade, Processo, Publicações, Workflow e Documentos com dados sob demanda
- [x] Barra superior com Dados, Atividades, Checklist, Comentários, Anexos e Histórico de alterações
- [x] Somente a seção escolhida visível e uma única rolagem na ficha
- [x] Testes de datas/mesclagem e verificação da compilação
- [x] Aviso de que o seletor Tarefa/Prazo/Ata altera o tipo da atividade
- [x] Ficha completa em Agenda, Lista, Compacta, Kanban, Calendário e Atividades, sem alterar o Painel de Controle
- [x] Aba Acompanhamento Especial somente em processos monitorados, com configuração, movimentações e divergências já registradas
- [x] Processo vinculado gerenciado na aba superior, fora dos dados da atividade
- [x] Desvinculação somente após confirmação explícita dentro da aba Processo
- [x] Polos ativo e passivo do processo vinculado no cabeçalho da ficha
- [x] Padronizar as duas barras de abas com ícones, mesma distribuição e mesmo fundo
- [x] Reduzir a altura vertical das barras de abas da ficha

## Tag de Acompanhamento Especial nas atividades (18/11/2026)
- [x] Bolinha vermelha com "A" em atividades de processos com Acompanhamento Especial
- [x] Minhas Responsabilidades: Agenda, Lista, Compacta, Kanban, Calendário, Atividades e ficha lateral
- [x] Painel de Controle: cartões e listas (resposta do usuário: também no Painel)

## Lentidão Santander Cível (01/12/2026)
- [x] Trava contra salvar duas vezes em Prazo, Evento e Audiência (Tarefa já tinha)
- [x] Busca de processo no cadastro de tarefa com espera de digitação e índice por dígitos
- [x] Lista de pessoas, etiquetas e permissões de menu reaproveitadas por 10 min
- [x] Regras de acesso de etiquetas/permissões de menu mais leves; herança de etiquetas do processo só no item novo

## Reversão das leituras DJEN de 27/11 (02/12/2026)
- [x] Identificar somente as leituras inseridas na operação anterior com disponibilização a partir de 26/11 ou publicação a partir de 27/11
- [x] Reverter 82 baixas da operação em lote, com cópia de segurança, preservando quatro baixas individuais anteriores e sem alterar outras pessoas/coordenações
- [x] Conferir os pendentes por data de disponibilização e publicação após a reversão: zero antes do limite, 82 com disponibilização/publicação em 26/11 e 46 com publicação em 27/11

## Separar pautas entre equipes
- [x] Regra automática, redistribuição, botão de explicação e mudar de equipe

## Upload da planilha da Dra. Tatiana (09/12/2026)
- [x] Mesmo botão e confirmação lateral das duas equipes
- [x] Leitura dos títulos e cores da Agenda, Audiências e Dispensas
- [x] Substituição restrita à equipe/coordenação/origem planilha, preservando DJEN
- [x] 13 testes aprovados e leitura validada com Agenda_2027.xlsx; compilação sem erros. Gravação autenticada não exercitada.

## Filtro após converter tarefa em prazo (09/12/2026)
- [x] Confirmar no registro do print o vínculo antigo com o modelo de tarefa DEFESA FICTA
- [x] Usar o modelo compatível com o tipo atual no Painel e em Minhas Responsabilidades
- [x] Manter a cor das etapas de workflow e não alterar a atividade nem seu histórico
- [x] 18 testes aprovados e compilação sem erros; filtro autenticado não exercitado no Supabase externo

## Reagendamento de um dia — Katarine (11/12/2026)
- [x] Ação explícita no topo da ficha, separada da situação e do salvamento da série
- [x] Preservar datas futuras e pessoas; tratar falhas sem ocultar a ocorrência original
- [x] 14 testes aprovados e reagendamento 09/12 → 10/12 conferido na ficha real com respostas simuladas; registros reais não alterados

## Teste DJEN Servidor com termos do Kurier (17/12/2026)
- [x] Coordenação criada com os 39 termos do relatório do Kurier; 14 ligados (primeira etapa).
- [ ] Conferir as duas primeiras buscas do Servidor (17h15 de 17/12 e 04h30 de 18/12): tempo total e publicações das outras coordenações. Aguarda as buscas rodarem.
- [ ] Planilha de conferência por equipe depois de 5 dias úteis de busca (a partir de 28/12/2026). Aguarda os dados.
- [ ] Ligar ou não os outros 25 termos: decisão do usuário depois da planilha.

## Quadro Atividades do Processo (22/12/2026)
- [x] Quadro lateral da ficha com abas Todas (padrão) e Pendências, sem limite de itens nem corte de altura
- [x] 2 testes da regra das abas aprovados; tela com login não conferida (Supabase externo)

## Lembrete personalizado nas atividades (22/12/2026)
- [x] Campos persistentes e cálculo da data com calendário da coordenação, sem ativar registros antigos
- [x] Opção Sim/Não, dias úteis e feriados e prévia em criação/edição de todos os tipos
- [x] Envio pela rotina existente, preferências e proteção contra duplicação
- [x] 17 testes aprovados; controles com respostas simuladas conferidos no navegador; revisão corrigida; versão 10.5.78 e manuais
- [ ] Conferir salvamento e entrega com conta real e canais da equipe; sessão autenticada do Supabase externo indisponível daqui

## Busca Geral nos quatro campos (29/12/2026)
- [x] Motor do Servidor: Geral consulta o DJEN por texto, advogado, parte e processo; 5 testes aprovados
- [x] Resultado da execução registra consultas adicionais, publicações trazidas a mais por campo e falhas
- [x] Busca pelo navegador conferida: usa o índice interno pelo conteúdo, mecanismo diferente; não alterada
- [x] Servidor de buscas (VPS Hostinger) atualizado com a versão 2026-12-29-geral-quatro-campos
- [x] Prova na Teste, termo OSMAR (29/12, 08h12–08h23 BRT): 18/12 (232 consultas extras, 0 falhas, 354 trazidas a mais por nomeAdvogado) e 17/12 (232 consultas extras, 0 falhas, 369 trazidas a mais por nomeAdvogado, 14 novas no TJPR — 13 das 16 da lista + 1 extra); 3 IDs restantes (818885212, 819193660, 819197216) acima da faixa TJPR de 17/12 no DJEN
- [x] Repetição de 19/12 e 21/12 na Teste, termo OSMAR (29/12, 08h32–08h40 BRT): 0 novas nas duas; os 3 IDs do TJPR continuam só via Kurier
- [ ] Consultar o DJEN pelo número dos 3 processos do TJPR, sem limite de data (aguarda decisão do usuário)
- [x] Planilha de conferência v3 (conferencia_kurier_teste_29-12-2026_v3.xlsx) entregue: 0 erros, cobertura alcançável subiu de 99,4% para 99,7% (em aberto caiu de 23 para 10)

## Comparação diária Kurier × Coordenação Teste (29/12/2026)
- [x] Tabelas dos resultados diários e das diferenças, com acesso só para administradores
- [x] Rotina de comparação com as regras da planilha de 29/12 (3.947 registros, 15/4 aproximados, 39 fora do DJEN conferidos)
- [x] Ligação à verificação pós-busca existente, de segunda a sexta, últimos 5 dias úteis
- [x] Carga de 17/12 a 29/12/2026
- [x] Tela Comparação Kurier × Teste com abas, filtros, conferência manual em painel lateral e planilha (10.5.94)
- [x] 8 testes das regras, teste da tela com dados simulados (scripts/test_comparacao_kurier_teste.py) e manual 10.5.94
- [ ] Conferir a primeira rodada automática depois da próxima busca do DJEN Servidor ou captura do Kurier

## Todos os termos da Coordenação Teste (29/12/2026)
- [x] Backup dos 39 termos; ativados os 25 restantes em Geral, outros campos e coordenações preservados
- [x] Nove buscas históricas enfileiradas somente para os 25 termos: todos os dias de segunda a sexta de 17 a 29/12, incluindo 25 e repetição explícita do dia 29
- [ ] Resultado das buscas históricas e atualização da comparação de 17 a 29/12: aguarda o servidor
- [x] Mínimo de 20 publicações ajustável, 10 testes das regras aprovados, tela e download da planilha conferidos com dados simulados, versão 10.5.95 e manuais; compilação OK
- [x] Revisão independente: possível falta de permissão não confirmada — consulta real confirmou UPDATE do campo mínimo para authenticated

## Parcelas no calendário do Painel (29/12/2026)
- [x] Conferir dados: 05ª PARCELA tem vencimentos 04/01 e 29/01; filtro Parcelamentos escondia as parcelas
- [x] Filtro, contagens, exportação e ocultação do cadastro principal representado pelas parcelas, sem mudar registros
- [x] 16 testes aprovados; calendário com filtro Parcelamentos e busca, mudança de mês, Lista, Excel baixado com duas parcelas/datas e abertura da segunda parcela conferidos com dados simulados; versão 10.5.96 e manuais
- [ ] Conferência com login da Jéssica após publicar: sessão real indisponível

## Parcelas: linha repetida e responsável (29/12/2026)
- [x] Conferir dados: PARCELAMENTO CPC (0020922-22.2020.5.04.0003) tem 3 parcelas; a 4ª linha era o cadastro principal vindo da busca por processo; Felipe Leite gravado como participante só no principal
- [x] Lista/Equipe ocultam o principal em qualquer leitura; parcelas mostram as pessoas do principal na tela e na planilha (10.5.97)
- [x] 6 testes da regra e teste de navegador com dados simulados (scripts/test_parcelas_responsavel.py)
- [ ] Conferência com login da Jéssica após publicar: sessão real indisponível

- [x] Migração Maciel: carga real concluída em 30/12/2026 (180 criados, 2 completados, 8 compartilhados, 380 vínculos de responsáveis); 190 conferidos campo a campo contra a planilha, 0 divergências; rotina temporária de carga removida.
- [x] Planilha de conferência da migração Maciel refeita com uma aba por item do resumo (Todos, Criados, Já eram da coordenação, Compartilhados e uma por cliente).
- [x] Termos DJEN na Coordenação Dra. Isabela Ribeiro: um por cliente (Protege, PROAIR, SEG, PROSESP, Marcelo Baptista de Oliveira), Busca Geral, 24 TRTs, nome completo com variações (escolha confirmada pelo usuário).

## Comparação Kurier × Teste no fluxo normal (30/12/2026)
- [x] Causa da retomada: 9 buscas avulsas de dias anteriores enfileiradas em 29/12; a de 22/12 parou e foi retomada sozinha
- [x] Fila: buscas agendadas antes das avulsas; retomada automática só de busca agendada
- [x] Sem novas buscas avulsas para a comparação; repescagem de 28/12 dispensada pelo usuário
- [ ] Conferir duração e resultado da busca agendada das 10:00 de 30/12 e a atualização da comparação em seguida (só depois que ela terminar)

## Redução da Busca Geral (30/12/2026)
- [x] Backup dos 39 termos da Teste e dos 11 gerais externos, com tipos originais conferidos
- [x] Teste devolvida a 33 Parte e 6 Advogado, todos ativos, sem nova busca passada
- [x] 11 gerais externos convertidos a Palavra-chave; 10 cópias Parte criadas e Hospital Santa Lucia reutiliza Parte já existente
- [x] Pares conferidos: 10 novos preservam todas as opções; cadastro Parte existente preservado
- [x] Conferir hash dos termos não envolvidos e registrar a decisão
- [ ] Medir duração e duplicação na próxima busca normal: depende da execução agendada; a das 10:00 foi cancelada e não foi reiniciada aqui

## Fila do Kurier (31/12/2026)
- [x] Leitura única da fila (resposta não reconhecida = não informado, nunca zero), com 4 testes
- [x] Registro da fila ao fim da busca automática (execucoes_agendadas.detalhes.fila_restante)
- [x] Botão "Ver publicações na fila", coluna "Na fila" e linha da última busca automática na tela de logins
- [x] Busca continua até esvaziar a fila de cada login; para após 2 etapas seguidas sem confirmação (itens de data futura/sem data)
- [x] Três funções publicadas
- [ ] Conferir o número real da fila e o formato da resposta do Kurier: depende de clique do usuário logado (tela não abre sem sessão) ou da próxima busca automática (01/01/2027 07:00)
- [ ] Retirar hoje o acumulado de 29–31/12: depende de o usuário usar Drenar fila ou autorizar nova busca

## Alertas de segurança em blocos (plano de 31/12/2026)
- [x] Bloco 1: trava "somente equipe ativa" em 121 tabelas e 7 pastas; 111 de 111 contas ativas passam; cópia das regras e comando de volta em backup-seguranca-20261231
- [ ] Bloco 0: desligar "Allow new users to sign up" no Supabase (depende do usuário)
- [ ] Conferir o Bloco 1 no primeiro dia útil (04/01/2027): Teste geral, buscas das 07:00 e 10:00 e uso normal da equipe
- [ ] Bloco 2: rotinas do banco (só depois do Bloco 1 conferido em dia útil)
- [ ] Bloco 3: alterar/apagar por coordenação, uma família por vez
- [ ] Bloco 4: inclusões em históricos e avisos
- [ ] Bloco 5: arquivos por processo e exclusão de autos
- [ ] Bloco 6: nova verificação e registro do que fica aceito
