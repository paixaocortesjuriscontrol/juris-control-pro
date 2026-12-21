# Resumo com IA sem repetir a movimentação

## Problema confirmado

Os dois exemplos estão gravados com o texto original curto e uma paráfrase da IA praticamente igual:

- `CERTIDÃO AUTOMÁTICA DE CIÊNCIA POR DOMICÍLIO ELETRÔNICO` virou `Certidão automática de ciência por domicílio eletrônico registrada no processo.`
- `ALVARÁ ASSINADO PELO JUIZ` virou `O alvará foi assinado pelo juiz.`

Hoje o prompt manda a IA dizer apenas o que o texto diz quando ele é curto, e o aviso sempre coloca esse resumo antes de `Texto original`. A ficha do processo repete a mesma apresentação. Dos três resumos de IA já gravados, todos são de movimentações curtas.

## Resultado esperado

- Movimentação curta e clara: mostrar uma única vez o texto do tribunal, com a categoria quando ela for útil.
- Movimentação longa ou complexa: mostrar o resumo somente quando ele sintetizar ou acrescentar informação útil, mantendo o texto original para conferência.
- Não usar o rótulo `Outra` como se fosse uma explicação da movimentação.
- Aplicar a mesma regra no WhatsApp, no e-mail e na ficha do processo.
- Não reenviar avisos antigos, não criar tarefas ou prazos e não alterar a frequência das consultas Judit.

## Alterações

1. **Orientar a IA a não parafrasear**
   - Quando o andamento já for curto e autoexplicativo, a IA devolverá apenas a categoria e deixará o resumo vazio.
   - Quando houver texto suficiente, o resumo deverá destacar o que aconteceu e os dados expressamente presentes, sem inventar prazo, valor, pessoa ou consequência jurídica.

2. **Bloquear repetição mesmo se a IA desobedecer ao prompt**
   - Comparar resumo e original sem diferenciar maiúsculas, acentos, pontuação nem palavras apenas formais.
   - Descartar o resumo quando ele só reescrever um andamento curto ou não acrescentar informação relevante.
   - Considerar categoria sem resumo como processamento concluído, evitando que a mesma movimentação fique pendente e seja enviada repetidamente à IA.

3. **Montar avisos mais enxutos**
   - Exemplo para o primeiro caso: `[Intimação] CERTIDÃO AUTOMÁTICA DE CIÊNCIA POR DOMICÍLIO ELETRÔNICO`.
   - Exemplo para o segundo: `ALVARÁ ASSINADO PELO JUIZ`.
   - Quando houver um resumo realmente útil, apresentar o resumo e, separadamente, o texto original; não usar essa estrutura dupla nos casos redundantes.

4. **Corrigir também a ficha do processo**
   - Exibir a categoria independentemente de existir resumo.
   - Mostrar o texto original uma única vez quando o resumo for redundante.
   - Só exibir o aviso `resumo feito por IA, confira` quando um resumo for efetivamente apresentado.
   - Aplicar o filtro também aos três resumos já gravados, sem editar seu histórico no banco.

5. **Registrar e publicar**
   - Atualizar a orientação técnica da função, a versão do sistema e o manual do Acompanhamento Especial.
   - Implantar a função `judit-acompanhamento-especial`; a equipe verá a mudança nas telas depois da publicação do aplicativo.

## Verificações

- Testes com os dois textos reais relatados, comprovando que nenhum deles sai duplicado.
- Teste de movimentação longa cujo resumo deve continuar aparecendo junto do original.
- Teste garantindo que resumo vazio com categoria válida não fica pendente nem provoca nova chamada.
- Testes de categoria desconhecida, resposta inválida e falha da IA, preservando o aviso com o texto original.
- Testes da apresentação na ficha e execução dos testes existentes da função antes da implantação.
- Nenhuma consulta paga real à Judit ou à IA será necessária para validar a regra.

## Detalhes técnicos

- Ajustar `supabase/functions/judit-acompanhamento-especial/resumoIa.ts` e a montagem dos avisos em `index.ts`.
- Ajustar `src/components/processos/AcompanhamentoEspecialEventos.tsx` e o helper de apresentação em `src/lib/resumoIaAcompanhamento.ts`.
- Manter a mesma regra determinística no servidor e no navegador, com os mesmos casos de teste, sem importar código Deno no aplicativo.
- Nenhuma migração, alteração de tabela, política de acesso, agenda ou configuração de coordenação é necessária.
