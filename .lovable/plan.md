# Testar o acesso ao Kurier pela Hostinger

## Objetivo

Verificar se consultar o Kurier a partir da VPS da Hostinger resolve o bloqueio, antes de mudar a rotina normal.

## O que foi confirmado

- O código da consulta ao Kurier chama o serviço diretamente nas funções do Supabase, sem passar pela Hostinger.
- O proxy da Hostinger está respondendo normalmente e exige autenticação.
- Ainda não foi possível fazer uma consulta ao Kurier pela Hostinger: o acesso SSH não está disponível nesta sessão e o teste autenticado pelo sistema depende da execução deste plano.

## Etapas

1. Verificar a configuração atual do proxy da Hostinger e tentar uma única consulta sem credenciais ao endereço do Kurier por ele.
2. Se o proxy não permitir esse destino, preparar uma função de teste separada e protegida na Hostinger, limitada ao domínio do Kurier. Não abrir um proxy genérico nem alterar o motor DJEN.
3. Se a instalação exigir acesso ao terminal da VPS, entregar o comando exato para o usuário executar. Não pedir senhas no chat.
4. Registrar o resultado: bloqueio 403 da Cloudflare, recusa de autenticação ou resposta válida. Recusa de autenticação sem credenciais demonstra apenas que o bloqueio inicial foi ultrapassado.
5. Se o bloqueio inicial desaparecer, testar uma consulta de leitura com uma credencial existente, sem confirmar recebimento nem modificar publicações.
6. Informar o IP de origem confirmado e o resultado. Não mudar a rotina automática para a Hostinger nesta etapa.

## Detalhes técnicos

- Reutilizar a autenticação do proxy existente apenas internamente; nunca exibir seu token.
- Para um endpoint separado, exigir autenticação, limitar domínio e caminhos do Kurier, restringir redirects, aplicar timeout e não registrar o cabeçalho Authorization.
- Identificar o IP observado na resposta da Cloudflare, se disponível, ou nos registros da consulta. Não confundir o IP de entrada da VPS com uma saída ainda não verificada.
- Não consultar serviços externos de eco de IP nesta etapa.
- Manter a consulta normal do Kurier e todas as buscas DJEN inalteradas.

## Critério de conclusão

Resultado de uma requisição feita efetivamente pela Hostinger, ou identificação precisa do acesso necessário para executar o teste. Uma resposta sem bloqueio não garante, sozinha, que a integração inteira voltou a funcionar.
