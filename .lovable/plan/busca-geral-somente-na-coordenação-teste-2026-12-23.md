# Busca Geral somente na Coordenação Teste

## Objetivo
Ampliar a cobertura da Coordenação **Teste DJEN Servidor**, procurando seus termos também no texto das publicações, e repetir a comparação com o Kurier para **17, 18 e 21/12/2026**.

## Situação conferida
- A Coordenação Teste tem 39 termos: 14 ativos (10 por parte e 4 por advogado) e 25 desativados.
- O banco aceita a modalidade Geral, e a validação existente permite encontrar o termo ou suas variações no conteúdo da publicação.
- Os termos ativos estão sem exclusões e sem condição concomitante; essa configuração será preservada exclusivamente na Teste.

## Execução
1. Guardar uma cópia das configurações atuais dos 14 termos, com identificação e modalidade original, para permitir retorno seguro.
2. Alterar apenas a modalidade dos 14 termos ativos e não arquivados da Coordenação Teste para **Geral**. Preservar nomes, variações, tribunais, demais campos e horários. Não ativar os outros 25 termos nem alterar coordenações reais.
3. Conferir os registros retornados: exatamente os 14 termos previstos em Geral; os 25 desativados e as demais coordenações permanecem inalterados.
4. Verificar o caminho existente para reexecutar a captura histórica e repetir as buscas de 17, 18 e 21/12/2026 somente na Teste, sem apagar publicações, leituras ou vínculos existentes. Se a ferramenta disponível não permitir reexecução histórica segura, informar o impedimento antes de qualquer alternativa que amplie o escopo.
5. Recalcular a comparação com o Kurier, mantendo a mesma identificação de publicações e os mesmos critérios da planilha anterior. Distinguir publicações já encontradas, recuperadas após a mudança, ainda ausentes e exclusivas da Teste.
6. Entregar uma nova planilha, preservando as anteriores, com percentuais gerais e por equipe, diferenças por termo/tribunal, sugestões e campo de conferência. Separar as menções potencialmente irrelevantes; não descartá-las automaticamente.

## Critérios de conferência
- Só os 14 termos autorizados mudam de modalidade.
- A comparação usa os mesmos três dias e identifica eventuais limitações da reconsulta histórica, inclusive publicações acrescentadas posteriormente pelo DJEN.
- A nova planilha apresenta os totais, denominadores dos percentuais e ganho de cobertura em relação à anterior, sem duplicar publicações.
- Menções no corpo não são tratadas automaticamente como publicações relevantes; a equipe decide sua utilidade.

## Limites e cuidados
Busca Geral pode aumentar o volume e o trabalho de conferência, principalmente em termos amplos como Santander. Não há garantia de recuperar todas as diferenças, e diários antigos fora do DJEN não passam a ser cobertos por essa mudança. Não alterar a separação entre Parte e Advogado nas demais coordenações, nem criar atividades ou mudar notificações como parte deste pedido.

## Detalhes técnicos
Atualização pontual em `monitoramentos_djen.tipo`, limitada ao ID confirmado da Coordenação Teste (`c0bfa925-6322-4fe0-abfe-2be1daa3235c`), aos IDs previamente conferidos e a `ativo = true` / `arquivado = false`. Não requer alteração de esquema nem mudança global da validação. Preservar a identidade e deduplicação da persistência unificada de publicações.
