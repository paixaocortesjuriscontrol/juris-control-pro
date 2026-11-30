# Cartões do Painel de Controle mais rápidos

## Como funciona hoje (conferido no código)
- Os cartões contam a lista do mês inteiro, que chega em partes de 1.000 itens, uma parte de cada vez. Enquanto falta alguma parte, o número fica com "…" e vai subindo.
- A contagem rápida feita direto no banco (`get_painel_totais`) foi desligada quando os cartões passaram a seguir a lista, porque contava o mês sem os filtros da tela e os números não batiam.

## O que fazer
1. **Medir antes**: cronometrar, com um usuário de agenda cheia (ex.: Dr. Jhonatan, Santander Cível, visão Escritório), quanto tempo leva cada parte e quantas partes o mês tem. Isso mostra se o gargalo está no banco ou no navegador.
2. **Contagem pronta no banco, com as mesmas regras da lista**: atualizar `get_painel_totais` para contar por tipo com a mesma visibilidade, a mesma janela de datas (mês, ou o dia no modo Lista) e os filtros mais usados (coordenação, pessoas, "Sou responsável", "Estou envolvido", situação). Os cartões mostram esse número na hora; quando a lista termina de carregar, passam a mostrar a contagem da lista (que precisa ser igual).
3. **Conferência obrigatória**: comparar a contagem do banco com a da lista em pelo menos 4 combinações (Pessoal, Escritório, modo Lista, com filtro de pessoa). Se algum número diferir, a contagem rápida não é ligada para aquela combinação. A regra "essa busca nova não pode alterar o resultado" continua valendo.
4. Para filtros que o banco não reproduz (comentários, recorte por cartão), os cartões continuam esperando a lista, como hoje.

## Detalhes técnicos
- Migração: nova versão de `get_painel_totais(...)` (STABLE, SECURITY INVOKER) apoiada em `_agenda_tarefas_visiveis` e nos mesmos critérios de `get_agenda_pessoal/escritorio`, com parâmetros de data início/fim, pessoas e situações; retorna uma linha com tarefa, ata, evento, prazo, audiência e parcelamento.
- `PainelControle.tsx`: reativar `doBanco` em `totalCard` usando `painelTotaisQuery` quando a combinação é suportada; `usePainelTotais` recebe a janela do modo Lista.
- Sem mudança nas telas além dos números aparecerem antes.
