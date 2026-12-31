# Teste geral depois das mudanças de segurança

## O que já conferi agora (31/12/2026, 20:37 de Brasília), só lendo

Período coberto: das 20:27 às 20:37, que inclui as mudanças das 20:31 (pastas privadas) e 20:33 (conta nova nasce inativa). O registro do Supabase disponível para mim só guarda esse intervalo.

- **Rotinas automáticas:** as 15 rotinas agendadas rodaram com sucesso nas últimas 6 horas, sem nenhuma falha (fila do DJEN Servidor, Kurier, DEJT/Pautas, avisos de eventos, parcelas e audiências, mudança de situação, agenda do dia, acompanhamento especial).
- **Banco:** nenhum erro registrado depois das mudanças.
- **Rotinas do servidor:** nenhuma chamada recusada ou com erro.
- **Login:** entradas e renovações de sessão respondendo normalmente.
- **Arquivos:** os únicos acessos recusados foram os meus dois testes sem login (documento de processo e pasta "equipe"), que é o resultado esperado. O modelo de importação continua abrindo.

O que isso não prova: ninguém abriu documento nem usou a Administração nesses 10 minutos, então as telas com login ainda não foram exercitadas.

Observação fora das mudanças de hoje: a rotina de lembretes de audiência informa "50 lembretes pendentes" a cada minuto, sem diminuir. Verifico a causa junto com o teste.

## O que proponho fazer

**1. Testes automáticos do projeto**
Rodar a suíte inteira de testes e conferir a tela de entrada da versão no ar (sem "Criar conta", login abrindo).

**2. Teste dos arquivos por dentro do sistema**
Pela rotina do servidor, gerar link temporário de uma amostra de documentos (os 2 convertidos, anexos de tarefas, anexos da Judit, backup Projuris) e confirmar que cada um abre. Só leitura; nada é gravado.

**3. Teste da criação de conta**
Criar uma conta de teste pelo caminho da Administração e outra pelo cadastro comum, conferir que a primeira nasce ativa com o perfil escolhido e a segunda nasce inativa e sem perfil, e apagar as duas em seguida. Depende de você aprovar, porque cria e apaga contas de teste.

**4. Roteiro de 5 minutos para você, com o seu login de administrador**
São as telas que eu não consigo abrir:
- Processos e Casos: abrir um processo, aba Documentos, abrir um PDF e anexar um arquivo pequeno.
- Documentos (menu): baixar um arquivo.
- Uma tarefa com anexo: abrir o anexo.
- Distribuição TST: abrir um anexo da Judit.
- Administração: criar um usuário de teste, entrar com ele em janela anônima e depois desativá-lo.
- Portal do cliente: entrar com uma conta de cliente, se houver uma de teste.

**5. Conferência no primeiro dia útil (segunda, 04/01/2027)**
Depois das buscas das 07:00 e 10:00, conferir DJEN Servidor, Kurier, DEJT/Pautas, comparação Kurier × Teste e e-mails de aviso, e te passar o resultado.

**6. Lembretes de audiência**
Descobrir por que os 50 lembretes ficam pendentes e te dizer o que são antes de mexer.

## Se algo falhar

- Documentos: volto a pasta a pública na hora e investigo (um comando, sem perda de arquivo).
- Contas: volto a regra anterior de conta nova ativa.
Os endereços antigos e as regras anteriores estão guardados em backup.

## Botão "Teste geral" na Administração

Só administradores veem. Ao clicar, abre um painel lateral à direita com a lista de conferências, cada uma com verde (ok), vermelho (falhou, com o motivo em linguagem simples) ou cinza (não foi possível conferir), e a data e hora de Brasília do teste.

Conferências do botão, todas só de leitura:
- **Login e perfil:** sua sessão é válida e o perfil é reconhecido.
- **Documentos:** gera link temporário de uma amostra de arquivos (documento de processo, anexo de tarefa, anexo da Judit) e confirma que cada um abre.
- **Pastas fechadas:** confirma que documento de processo não abre por endereço público.
- **Modelo de importação:** continua abrindo.
- **Cadastro:** confirma que a tela de entrada não cria conta com perfil (lê a regra, sem criar conta).
- **Buscas automáticas:** última execução do DJEN Servidor, Kurier e DEJT/Pautas, com situação e horário; vermelho se a última falhou ou se passou do horário previsto em dia útil.
- **Avisos:** filas de e-mail e lembretes sem itens parados há mais de 1 hora.
- **Rotinas agendadas:** nenhuma com falha nas últimas 24 horas.

O botão não cria, altera nem apaga nada, e não faz consulta paga (Judit, Kurier). Serve para repetir depois de cada bloco de segurança.

## Detalhes técnicos

- Item 1: `bun test` e Playwright na tela `/auth` publicada.
- Item 2: leitura via `supabase--curl_edge_functions` em função existente que assina com a chave de serviço, ou consulta em `storage.objects` casando com `documentos.url`, `judit_anexos.storage_path` e `processos_documentos_download.storage_path` para achar caminhos sem objeto.
- Item 3: `admin-criar-usuario` exige sessão de admin; sem ela, o teste do caminho administrativo fica no roteiro do item 4 e eu testo só o cadastro comum (conta `teste-seguranca-…@juriscontrol.adv.br`, removida ao final pelo painel de usuários, já que não tenho a chave de serviço).
- Item 5: `execucoes_servidor`, `kurier_execucoes`, `execucoes_agendadas`, `cron.job_run_details` e registros `function_edge_logs` com status ≥ 400.
- Botão: nova edge function `teste-geral-sistema` (confere `user_roles.role = admin` pelo login, lê `execucoes_servidor`, `kurier_execucoes`, `execucoes_agendadas`, `notificacoes_fila`, `lembretes_audiencia` e uma função do banco restrita ao servidor para `cron.job_run_details`; assina e faz HEAD em amostra de `documentos_processos`); regras de verde/vermelho em `src/lib/testeGeral.ts` com teste; painel `TesteGeralSheet.tsx` em `Sheet side="right"` chamado de `Administracao.tsx`; versão 10.5.104.
- Item 6: `lembretes_audiencia` pendentes por data e erro da função `processar-lembretes-audiencia`.
