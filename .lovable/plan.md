# Kanban mais leve no Painel de Controle

## Objetivo
Abrir o Kanban sem montar milhares de cartões de uma vez. A escolha é mostrar **50 concluídos por vez**, mantendo o total e permitindo navegar pelos demais.

## O que foi confirmado
- O Kanban atual monta todos os cartões de todas as colunas.
- As buscas de responsáveis/envolvidos, partes, comentários e indicadores de atividades e workflows recebem a lista inteira do Kanban.
- O Painel também consulta indicadores compartilhados antes de entregar os itens ao Kanban. Limitar apenas os cartões não elimina essas consultas.
- A ordenação atual prioriza publicação mais recente e depois a data de referência do item.

## Mudanças
1. **Paginação independente por coluna**
   - Exibir até 50 cartões por coluna, incluindo Concluídos, para evitar que outra coluna grande mantenha a lentidão.
   - Manter no cabeçalho o total completo dos itens filtrados, não o número da página.
   - Mostrar “1–50 de 3.434”, por exemplo, com Anterior e Próxima. Trocar de página substitui os cartões; não acumula os anteriores.
   - Preservar a classificação e a ordenação existentes.
   - Reiniciar na primeira página ao trocar os filtros ou o período. Ao atualizar os itens, ajustar páginas que deixarem de existir.

2. **Detalhes apenas para os cartões da página**
   - Agrupar os cartões das páginas atuais e usar apenas esse conjunto nas buscas de pessoas, partes, comentários e indicadores específicos do Kanban.
   - Montar as etapas do workflow apenas nos cartões exibidos.
   - Preservar responsáveis e envolvidos, partes, publicação, anexos e acompanhamento especial; não remover informações para ganhar velocidade.

3. **Evitar trabalho duplicado no Painel**
   - Revisar as consultas compartilhadas para não buscar indicadores de todos os itens apenas para decorar cartões que não estão sendo exibidos.
   - Manter consultas completas quando forem necessárias para filtros, classificação, ordenação ou contagens. Em particular, não paginar antes de aplicar os filtros nem perder a data de publicação usada na ordenação.
   - Preservar o comportamento das outras visões do Painel.

## Proteção do funcionamento
- Sem apagar, concluir, reagendar ou modificar atividades.
- Sem mudanças no Supabase, nas permissões ou nas rotinas automáticas.
- Manter os totais, os filtros Pessoal/Escritório, o período escolhido e a abertura da ficha lateral.
- A melhoria reduz cartões e buscas complementares. Não promete eliminar o tempo da leitura principal da agenda, que continuará necessário para os totais e filtros.

## Conferência
- Testar mais de 3.400 concluídos: primeira página com 50 cartões, total integral, páginas intermediárias e última página, sem repetição nem perda de itens.
- Testar zero, 1, 50 e 51 itens; navegação independente das colunas; mudança de filtro; redução de uma coluna após atualização.
- Testar preservação da classificação e ordenação existentes.
- Conferir que as buscas de detalhes recebem apenas os cartões das páginas atuais, salvo consultas necessárias para filtros e ordenação.
- Conferir abertura de ficha e detalhes dos cartões, além de Lista e Calendário sem regressão.
- Comparar quantidade de cartões montados, consultas complementares e tempo de exibição antes/depois no mesmo cenário.
- Se a prévia não oferecer uma sessão autenticada, registrar essa limitação e não declarar a tela real validada.

## Detalhes técnicos
- Alteração principal em `src/components/painel/KanbanItensAgenda.tsx`, com separação entre grupos completos e páginas visíveis.
- Integração pontual em `src/pages/PainelControle.tsx` para evitar consultas de indicadores fora da visão que os utiliza, preservando dependências dos filtros.
- Helper testável em `src/lib` para seleção de páginas, totais e ajuste dos limites, com testes pequenos para as regras acima.
- Reutilizar os hooks e controles existentes, sem novas dependências.
