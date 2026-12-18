# Recursos equivalentes ao Argos e ao Dutch no Juris Control

## Objetivo

Implantar os dois recursos em etapas:

1. **Movimentações inteligentes**: leitura pontual da carteira em lote, classificação das novidades, resumo objetivo e avisos no monitoramento recorrente, com a IA definida por coordenação: ligada para todos os processos ou escolhida em cada processo.
2. **Análise de litigância**: leitura de petições iniciais e documentos relacionados, indícios explicáveis, pontuação para priorização e revisão humana.

A primeira etapa vem antes porque aproveita o Acompanhamento Especial já existente. Nenhuma etapa criará outra fonte de consultas processuais nem substituirá a Judit neste momento.

## O que já foi confirmado no projeto

- O Acompanhamento Especial já consulta a Judit, grava novas movimentações, atualiza a ficha e envia avisos por sino, e-mail e WhatsApp.
- Já existe classificação determinística para decisões, recursos e trânsito em julgado, mas os eventos do Acompanhamento Especial ainda não guardam categoria e resumo de IA.
- A execução manual aceita processos selecionados; a tela atual oferece apenas a execução por horário, sem uma experiência de saneamento da carteira.
- A frequência automática escolhida pelo escritório é diária por 5 dias úteis após movimentação ou ativação e, depois, a cada 2 dias úteis. O acionamento manual continua permitido, inclusive no fim de semana.
- Há extração e indexação de texto de PDF por página em partes da ficha e nos módulos TST, além de análises com o Gemini do escritório. A análise genérica da aba Documentos não será a base da leitura de PDF, pois para arquivo binário pode enviar apenas o nome.
- Não foi localizada uma integração cadastral capaz de confirmar oficialmente endereço, óbito ou situação na OAB. Esses itens não serão apresentados como confirmados sem uma fonte adequada.

## Etapa 1 — Movimentações inteligentes

### 1. Escolha por coordenação e por processo

- Cada coordenação terá, na sua página de gestão, a definição **Resumo das movimentações com IA** com duas formas de uso:
  - **Todos os processos**: todo processo da coordenação em Acompanhamento Especial recebe classificação e resumo, inclusive os que forem marcados depois.
  - **Escolha em cada processo**: a IA só atua nos processos em que alguém ligar a opção na ficha.
- Toda coordenação começa em **Escolha em cada processo**, com a opção desligada em todos os processos. Assim nada muda nem gera chamada de IA até a coordenação decidir.
- Só coordenadores da coordenação e administradores alteram essa definição; a regra é garantida no banco, não apenas na tela.
- Na ficha do processo, junto do interruptor de **Acompanhamento Especial**, aparece a opção **Resumo das movimentações com IA**, disponível somente com o acompanhamento ativo:
  - na forma **Escolha em cada processo**, quem pode editar o processo liga ou desliga;
  - na forma **Todos os processos**, a opção aparece ligada e travada, com o aviso "definido pela coordenação".
- A mesma opção aparece no cadastro em lote do acompanhamento, respeitando a forma escolhida pela coordenação.
- Ao voltar de **Todos os processos** para **Escolha em cada processo**, as escolhas individuais feitas antes são preservadas.
- Com a IA sem efeito no processo, consultas, gravação das movimentações e avisos continuam exatamente como hoje, sem nenhuma chamada de IA.
- Com a IA valendo, somente as movimentações novas são resumidas; eventos antigos não são processados retroativamente sem uma ação expressa.
- Registrar quem alterou a definição da coordenação ou a opção do processo e quando, sem mexer no indicador principal do Acompanhamento Especial.
- Saneamento e rotinas automáticas respeitam essa definição; uma execução em lote não liga a IA silenciosamente.

### 2. Classificar e resumir cada novidade

- Classificar cada movimentação nova dos processos em que a IA estiver valendo como **decisão, intimação, trânsito em julgado, baixa, prazo ou outra**.
- Usar primeiro códigos CNJ e regras de texto; chamar IA para o resumo e para casos ambíguos, sem deixar a IA inventar fatos, datas ou prazos.
- Guardar no próprio evento: categoria, resumo, confiança, origem da classificação, modelo utilizado, data do processamento e eventual erro.
- Mostrar na ficha do processo a categoria, o resumo e o texto original, permitindo conferir a fonte.
- Se a IA falhar, a movimentação continuará gravada e o aviso original continuará funcionando; o resumo ficará pendente para nova tentativa.
- Não criar tarefa ou prazo automaticamente a partir dessa classificação.

### 3. Saneamento pontual da carteira

- Acrescentar no Acompanhamento Especial a ação **Saneamento da carteira**.
- Permitir escolher coordenação e processos, com pesquisa e seleção em lote limitada ao que o usuário pode acessar.
- Antes de iniciar, mostrar quantos processos serão consultados e quando haverá consulta em tribunais superiores, preservando a confirmação de custo.
- Executar pela mesma rotina atual, sem uma segunda integração com a Judit.
- Apresentar andamento e um relatório final com consultados, sem dados, falhas, novidades e categorias encontradas.
- Evitar consultas duplicadas quando duas pessoas acionarem o mesmo processo ao mesmo tempo: a segunda execução aguarda a primeira, em vez de repetir a chamada em paralelo.
- Reutilizar o histórico de execuções para guardar o tipo de rodada e seu resumo, sem criar outro agendamento.

### 4. Rotina agendada e avisos

- Manter os horários, a economia de consultas e a regra de fins de semana já aprovados.
- Incluir categoria e resumo no aviso consolidado já enviado por processo; não criar um e-mail adicional de IA.
- Manter as partes no assunto e no corpo, sem usar a palavra Judit.
- No saneamento, mostrar o relatório da rodada na tela; as novidades seguem as regras atuais de aviso, sem uma segunda notificação pelo resumo.
- A IA das rotinas automáticas usa sempre o Gemini do escritório. Uma análise manual pode usar a IA pessoal escolhida pelo usuário, seguindo a regra já aprovada.

### 5. Validação da primeira etapa

- Testar cada categoria, movimentações ambíguas, texto sem data e falha de IA sem perda do evento.
- Confirmar que processo com a opção desligada não faz chamada de IA e continua recebendo o acompanhamento e os avisos atuais.
- Testar as duas formas da coordenação: em **Todos os processos** um processo recém-marcado já recebe resumo; em **Escolha em cada processo** só o processo ligado recebe; a troca entre as formas preserva as escolhas individuais; quem não é coordenador nem administrador não consegue alterar a definição.
- Reprocessar uma amostra de eventos já gravados, sem novas consultas pagas à Judit, e pedir revisão da equipe antes de ampliar.
- Conferir que duas rodadas simultâneas não duplicam consultas e que os avisos não são repetidos.
- Publicar somente depois dos testes da prévia; a equipe verá a mudança após a publicação.

## Etapa 2 — Análise de litigância em petições

### 1. Entrada e relatório

- Criar uma tela central para enviar petições em PDF, vincular ao processo e ordenar os casos por pontuação.
- Na ficha do processo, permitir selecionar petição inicial, procuração e outros documentos já anexados para uma nova análise.
- Ler o texto real por página. PDF digitalizado sem texto ficará como **não avaliado**, com orientação para enviar uma versão pesquisável; não será tratado como documento sem risco.
- Exibir pontuação, nível de prioridade, cada regra avaliada, evidência, página, documento e grau de confiança.
- Guardar histórico, regra utilizada, documentos analisados, modelo de IA, autor, data e revisão humana, sem sobrescrever campos do processo automaticamente.

### 2. Verificações possíveis com documentos e base interna

- **CPF**: localizar o documento do autor e validar matematicamente os dígitos; comparar petição e procuração quando ambos existirem. Exibir o CPF de forma mascarada no relatório.
- **Procuração**: comparar sua data com a data da inicial ou distribuição e sinalizar mais de 180 dias antes, mesmo dia ou data posterior. Data ambígua ou ausente fica sem pontuação, com explicação.
- **Endereço**: comparar endereços presentes nos documentos e nos cadastros acessíveis do escritório. O resultado será “divergência documental”, não validação cadastral oficial.
- **Advogado recorrente**: contar processos por OAB e, quando ausente, por nome normalizado, separando por área jurídica. O alerta usa a regra “mais de 25”, portanto 25 não dispara e 26 dispara. O relatório informa o alcance da contagem; usuários comuns não recebem dados de outras coordenações, e somente administradores podem analisar o escritório inteiro.
- **Instruções ocultas para IA**: inspecionar texto invisível, branco, muito pequeno, fora da página e padrões de comando dirigidos à IA. O conteúdo do PDF será sempre tratado como dado, nunca como ordem; nenhum link ou instrução do documento será executado.
- **Óbito e situação na OAB**: registrar indício somente quando houver evidência documental explícita. Sem fonte externa, o relatório mostrará “não verificado”, nunca “regular” ou “irregular”.

### 3. Pontuação explicável e revisão

- Usar pesos versionados e visíveis para a equipe, com níveis de prioridade baixo, médio e alto.
- Calcular a pontuação apenas sobre regras efetivamente avaliáveis, para que documentos ou fontes ausentes não façam um caso parecer seguro.
- Separar “sem indício”, “indício encontrado” e “não avaliado”.
- Apresentar o resultado como **indícios para revisão**, nunca como declaração automática de litigância abusiva ou conduta ilícita.
- Permitir que o advogado marque a análise como revisada e registre observação, mantendo o resultado original para auditoria.

### 4. Processamento em lote e segurança

- Criar uma fila com estados na própria análise, processando poucos documentos por vez e mostrando falhas por arquivo.
- Limitar tamanho e quantidade de páginas por execução, sem travar a navegação.
- Aplicar isolamento por coordenação às análises, achados, documentos e contagens; a autorização não dependerá apenas da tela.
- Não enviar conteúdo para fornecedor externo novo nem alterar dados de outras coordenações.
- Não gerar tarefas, prazos, cobranças ou avisos automáticos a partir da pontuação nesta primeira versão.

### 5. Validação da segunda etapa

- Testar CPF válido e inválido; procuração com 180 e 181 dias, no mesmo dia e posterior; advogado com 25 e 26 ações.
- Criar PDFs de teste com texto branco, invisível, muito pequeno e fora da página, confirmando detecção e neutralização das instruções.
- Conferir que falta de procuração, PDF sem texto e ausência de fonte externa ficam como não avaliados.
- Validar uma amostra com advogados da equipe, comparando pontuação e evidências antes de usar o resultado para priorizar a carteira.

## Etapa posterior — Fontes cadastrais externas

Avaliar separadamente fornecedores ou fontes oficiais autorizadas para situação na OAB, óbito e endereço cadastral. Essa etapa depende de disponibilidade, autorização, custo e tratamento de dados pessoais; nenhum provedor será contratado ou integrado sem aprovação.

## Detalhes técnicos

- Adicionar em `coordenacoes` a forma de uso da IA no acompanhamento (`por_processo` como padrão, ou `todos`) com autor e data, gravada por uma função que confere coordenador/administrador; adicionar em `processos` a opção individual e seus campos de auditoria. A rotina considera a IA valendo quando a coordenação está em `todos` ou quando a opção do processo está ligada; adicionar campos de classificação e resumo a `acompanhamento_especial_eventos`. Não alterar o histórico nem exigir nova consulta à Judit para isso.
- Reutilizar `execucoes_acompanhamento_especial.detalhes` para identificar o saneamento e seu resultado.
- Criar `analises_litigiosidade` e `analises_litigiosidade_achados`, com RLS pela coordenação do processo, escrita controlada pelo servidor e índices por processo, coordenação, situação e pontuação.
- Criar funções de servidor com JWT, validação de parâmetros e checagem de acesso ao processo; usar `geminiChatCompletionsFetch` para toda chamada de IA e o adaptador Gemini já existente.
- Usar `pdfjs-dist` para extração por página e inspeção dos operadores do PDF. Não reutilizar o caminho que analisa PDF binário apenas pelo nome do arquivo.
- As leituras de texto para a nova análise terão checagem explícita da coordenação; políticas genéricas de autenticado não serão tratadas como autorização suficiente.
- Manter registros de consumo de IA e Judit, com origem da credencial e sem expor chaves ou CPF completo em registros técnicos.

## Fora deste plano

- Substituir a Judit ou retomar MNI como fonte única.
- Alterar a frequência de consultas já aprovada.
- Criar prazos automaticamente a partir de movimentações ou da pontuação.
- Acusar automaticamente autores ou advogados de conduta abusiva.
- Mudar o formato atual dos avisos de outras rotinas.
