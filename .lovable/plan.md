# Descobrir o IP de saída usado na consulta ao Kurier

## Resposta à pergunta

**Não, a consulta ao Kurier não passa pela Hostinger.** Ela roda nas Edge Functions do Supabase: a rotina `executar-kurier-agendado` dispara a `kurier-consultar-publicacoes`, que chama o endereço `https://www.kurierservicos.com.br/wsservicos` diretamente, sem proxy. O pool de VPS da Hostinger (`djen_proxy_pool`) é usado só pelo DJEN.

Isso tem uma consequência prática: **não existe um IP fixo nosso para informar**. As Edge Functions do Supabase saem por uma faixa de endereços que muda conforme a máquina que atende cada chamada.

## Como descobrir o IP

Caminho mais rápido (não exige nada aqui): pedir ao suporte do Kurier que **consulte os logs da Cloudflare** e informe o IP de origem das requisições recusadas entre 29/12/2026 07h00 e 31/12/2026 10h07. Eles têm o IP registrado em cada bloqueio.

Caminho que fazemos nós: criar uma função temporária que pergunta "qual é o meu IP?" a um serviço externo e devolve a resposta. Assim vemos exatamente de onde saem as chamadas do Kurier.

## O que será feito

1. Criar uma função temporária que consulta um serviço de eco de IP e devolve o endereço usado na saída.
2. Executar essa função várias vezes seguidas, porque cada chamada pode sair por um endereço diferente, e reunir os distintos.
3. Remover a função temporária em seguida.
4. Entregar a lista de endereços pronta para colar no chamado do Kurier.

## Detalhes técnicos

- Função nova em `supabase/functions/descobrir-ip-saida/`, com `verify_jwt = true` e sem acesso a dados do escritório: ela só faz um `fetch` externo e devolve o texto recebido.
- Execução em série pelo `curl`, cerca de 12 chamadas, para cobrir a variação de endereços.
- Remoção da função e da entrada correspondente em `supabase/config.toml` ao final, sem deixar rastro no projeto.
- Nada é gravado em banco e nenhuma credencial do Kurier é lida.
