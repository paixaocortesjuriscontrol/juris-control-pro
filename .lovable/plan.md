# Fila do Kurier: botão de consulta e registro automático

## Objetivo
Mostrar quantas publicações ainda estão aguardando retirada no Kurier, por login e no total, de duas formas: consulta na hora, por botão, e registro automático ao fim de cada busca agendada (07:00, 11:00 e 16:00).

## O que você vai ver

1. Botão "Ver publicações na fila"
   - Fica em Configurações → DJEN Termos Kurier, no cartão "Logins Kurier", ao lado de "Adicionar".
   - Ao clicar, o sistema pergunta ao Kurier e mostra, em cada linha da lista, uma coluna "Na fila" com o número daquele login, e no topo o total e a hora da consulta (horário de Brasília).
   - Se um login falhar, a linha mostra "não foi possível consultar" com o motivo, sem zerar os demais.
   - A consulta só lê o número: não retira nem confirma publicações.

2. Registro automático depois de cada busca
   - Ao terminar a busca agendada, o sistema consulta a fila de cada login e guarda o resultado junto com a execução.
   - No mesmo cartão aparece a linha "Última busca automática: data e hora — N publicações ainda na fila", com o detalhe por login.
   - Quando sobrar fila, a linha fica destacada e lembra que o botão "Drenar fila", que já existe em cada login, retira o restante.
   - Se a consulta da fila falhar, a busca continua valendo como concluída; só o número fica como "não informado".

## Cuidado importante
Hoje, quando o Kurier responde em um formato que o sistema não reconhece, a consulta devolve 0. Isso poderia mostrar "fila vazia" sem ser verdade. O plano corrige: resposta não reconhecida passa a aparecer como "não informado", nunca como zero.

## Passos
1. Conferir a resposta real do Kurier com um login ativo (pela Hostinger) e ajustar a leitura do número ao formato que vier.
2. Criar a leitura única da fila, usada pelo botão e pela rotina automática.
3. Acrescentar o registro da fila ao fim da busca agendada.
4. Acrescentar o botão, a coluna "Na fila" e a linha da última busca automática no cartão de logins.
5. Testes da leitura (número simples, resposta em outro formato, resposta não reconhecida, falha de um login) e conferência na tela.
6. Depois da busca das 16:00, conferir o número registrado e avisar você.

## Detalhes técnicos
- Novo `supabase/functions/_kurier-shared/quantidadeFila.ts`: `consultarFilaKurier(admin, creds)` devolve `{ credencial_id, login, total: number | null, http, erro? }`; `total = null` quando o corpo não é número nem JSON com campo conhecido. Usa `fetchKurierViaHostinger`, como as demais chamadas.
- `kurier-quantidade-disponivel` passa a usar esse helper (mesma autorização por `user_roles`: admin, coordenador, assistente_coordenador); resposta ganha `consultado_em` e `total_geral` só soma valores não nulos.
- `executar-kurier-agendado`: ao concluir todos os tracks, chama o helper uma vez e grava em `execucoes_agendadas.detalhes.fila_restante = { consultado_em, total_geral, por_login[] }`, dentro de try/catch que não altera o status da execução. Sem mudança de esquema (campo jsonb já existente) e sem novas permissões.
- `KurierCredenciaisPanel.tsx`: mutação `supabase.functions.invoke("kurier-quantidade-disponivel")`, coluna "Na fila" e consulta da última linha de `execucoes_agendadas` do tipo Kurier para exibir `fila_restante`.
- Testes Deno para o helper em `_kurier-shared`; publicação das duas funções alteradas.
- Nenhuma alteração na VPS nem no Caddy.

## Fora do escopo
- Retirar automaticamente o que sobrar na fila (continua manual pelo "Drenar fila").
- Alerta por e-mail quando sobrar fila.
