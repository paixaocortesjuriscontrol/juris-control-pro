# Limite e fatal em 24/12 aparecendo em 28/12 (Giovanna, Santander Cível)

## O que a conferência mostrou

Lido no histórico de alterações e no cadastro, em horário de Brasília, até 23/12/2026 às 20h10.

1. O dia 24/12 não é tratado como feriado nem como recesso. A única data pulada em dezembro é o Natal (25/12), e só nos prazos calculados por dias úteis.
2. Nenhuma regra do banco nem rotina agendada troca data limite ou fatal. Toda mudança gravada tem uma pessoa logada.
3. Defesas: desde 21/12, só uma defesa tem gravação de limite e fatal para 24/12 (hoje às 19h35, pela conta da Giovanna) e ela continua em 24/12. Não existe defesa com registro de ter sido gravada em 24/12 e depois ido para 28/12.
4. Há 54 defesas em 28/12. Treze foram levadas para lá pela conta dela em 21/12 às 19h45, de uma vez, vindas de 21/01/2027.
5. Itens que não são defesa: cinco "ENCERRAMENTO: EXTINÇÃO SEM MÉRITO" que ela pôs em 24/12 às 15h18 foram para 28/12 às 18h56, todos no mesmo segundo, pela conta dela. Gravação no mesmo segundo é o padrão do Remanejar em lote. Três já voltaram para 24/12.

Conclusão: para as defesas, o mais provável não é o sistema ter trocado 24/12 por 28/12, e sim a gravação de 24/12 não ter acontecido, ficando a data antiga (28/12). Encontrei dois pontos da tela que explicam isso, ainda não reproduzidos:

- Na ficha do prazo, ao mudar datas, o botão Salvar não grava de imediato: abre um aviso "Confirme as datas" que exige um segundo clique em "Confirmar e salvar". Sem esse clique a ficha pode ser fechada e a data nova se perde sem erro.
- No Remanejar em lote, a regra de data usada antes continua preenchida depois de aplicar e a busca abre com o mês inteiro; uma nova seleção leva junto itens recém-agendados.

O que não consegui confirmar daqui: em qual tela ela digitou 24/12, porque não tenho acesso à sessão dela. Por isso o primeiro passo é reproduzir.

## Passos

1. Reproduzir antes de corrigir
   - Abrir a ficha de um prazo em 28/12 com dados simulados, trocar limite e fatal para 24/12 e salvar pelos caminhos existentes (ficha lateral, visão geral do processo, edição direta na lista, Remanejar em lote), conferindo o que é enviado para gravar em cada um.
   - Repetir com o relógio do navegador depois das 21h, para descartar troca de dia por fuso.
   - Se algum caminho enviar 28/12 ou não enviar nada, esse é o defeito a corrigir primeiro, com teste da regra.

2. Salvar datas sem perda silenciosa (ficha de prazo, tarefa, evento e audiência)
   - A confirmação das datas passa a ficar dentro do painel lateral, fixa no rodapé, junto do botão Salvar.
   - Fechar o painel com datas alteradas e não gravadas pede confirmação ("As datas novas não foram salvas").
   - Depois de gravar, o aviso de sucesso mostra as datas gravadas (ex.: "Salvo: limite 24/12, fatal 24/12").

3. Remanejar em lote sem armadilha
   - Limpar as regras de data e de responsável depois de aplicar.
   - Conferência de/para agrupada por data antes de gravar (ex.: "24/12 → 28/12: 5 itens"), destacando itens cuja data foi alterada no mesmo dia.
   - "Desfazer este remanejamento" ao terminar, só para itens não alterados depois.

4. Mesma data nas duas telas
   - Na visão geral do processo, mostrar a data limite como principal e a fatal ao lado quando for diferente (hoje aparece a fatal primeiro, e o calendário usa a limite).

5. Lista para a Giovanna conferir
   - Planilha com as 54 defesas em 28/12 e as demais atividades que saíram de 24/12 em 23/12 (processo, título, responsáveis, data anterior, data atual, hora e conta de cada mudança).
   - Nenhuma data será alterada por mim; a devolução para 24/12 fica com a coordenação.

6. Conferência e versão
   - Testes das regras novas, conferência na tela com dados simulados, nova versão e aviso de que a equipe só vê depois de publicar.

## Detalhes técnicos

- `src/components/prazos/PrazoDialog.tsx`: bloco `resumoDatas`/`confirmacaoDatas` em `handleSubmit` (retorna sem gravar até a confirmação); mesmo padrão a conferir em `NovaTarefaDialog`, `EventoDialog` e `EditarAudienciaDialog`.
- `src/components/painel/RemanejamentoTarefasSheet.tsx`: estado `regras` não é limpo em `aplicar`; `proximoDiaUtil` só pula fim de semana.
- `src/components/processos/ProcessoItensLateral.tsx`: data exibida prioriza `data_fatal`.
- Helpers novos em `src/lib` (agrupamento de/para, desfazer do lote, texto das datas gravadas) com testes `node:test`.
- Sem mudança no Supabase, em permissões, feriados da coordenação ou regras de dia útil.

## Ideias opcionais

- Registrar no histórico uma linha por remanejamento em lote (quem, quantos, de/para).
