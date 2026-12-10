# Corrigir avisos perdidos do Acompanhamento Especial

## Problema
A rotina do Acompanhamento Especial tenta gravar os avisos no sininho (ex.: "processos sem retorno da Judit") com o tipo `acompanhamento_especial`. A tabela de notificações só aceita info, warning, success e djen, então o aviso é recusado, some e aparece como erro no painel do Supabase.

## O que muda
- Os avisos dessa rotina passam a ser gravados como **warning** (aviso amarelo), e chegam normalmente às pessoas.
- Sem mudança no banco.
- Os e-mails e os alertas que já funcionam continuam iguais.

## Detalhes técnicos
- `supabase/functions/judit-acompanhamento-especial/index.ts`: em `notificarUsuarios`, mapear qualquer `tipo` fora de `info|warning|success|djen` para `warning`; as chamadas nas linhas ~837 e ~1063 deixam de mandar `acompanhamento_especial` e passam `warning`, e a origem continua em `dados`.
- Registrar o erro do insert em `console.error`, em vez de ignorá-lo em silêncio.
- Conferir nos logs da função, após a próxima execução, que não há mais `notificacoes_tipo_check`.
