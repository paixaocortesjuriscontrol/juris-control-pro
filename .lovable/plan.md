# Comparação diária Kurier × Coordenação Teste

## Objetivo

Dar ao escritório, todo dia útil, a mesma conferência que hoje é feita à mão em planilha, em uma tela do sistema, para decidir com segurança o que pode ser retirado do Kurier.

## O que você vai ver

Uma tela nova, **Comparação Kurier × Teste**, no menu do DJEN, visível só para administradores (como a Valida Kurier), com as mesmas abas da planilha:

1. **Resumo** – registros do Kurier, mesmo ID na Teste, aproximados, fora do DJEN, termo que não consta da publicação, ainda não capturadas, cobertura total e cobertura do que é alcançável por nome.
2. **Por termo** – os mesmos números por termo monitorado.
3. **Por tribunal** – os mesmos números por tribunal ou diário.
4. **Só no Kurier** – linha a linha: termo, data, tribunal, processo, ID do DJEN, ID do Kurier, classificação, explicação e ação sugerida.
5. **Aproximados** – mesmo processo com outro ID, com a indicação se o texto confere.
6. **Teste sem Kurier** – o que a Teste achou e o Kurier não trouxe.
7. **Outro termo** – publicações que estão na Teste, mas ligadas a outro termo.
8. **O que pode sair do Kurier** – um veredito por termo e por fonte:
   - **Pode sair**: sem nenhuma perda real no período observado.
   - **Ainda não**: há publicações com o termo que a Teste não capturou.
   - **Depende do Kurier**: o conteúdo vem de diários fora do DJEN, que a Teste não consulta.
   - **Sem base**: termo ainda desligado na Teste, portanto sem comparação.

No topo: escolha do dia ou do período, histórico dos dias já comparados, hora da última atualização (horário de Brasília), botão **Atualizar agora** e botão **Baixar planilha**, que gera o Excel no mesmo formato das conferências já entregues.

Em cada linha de diferença haverá um campo de **conferência manual** (por exemplo, "ruído do Kurier" ou "confirmado como a mesma publicação") com observação. O que for marcado à mão é mantido quando a comparação é refeita.

## Quando a rotina roda

- De segunda a sexta, sempre que terminar uma busca do DJEN Servidor ou uma captura do Kurier.
- Usa a verificação pós-busca que já existe no sistema (a mesma das Pautas e da Distribuição TST). Não cria um novo agendamento.
- A cada rodada refaz os **últimos 5 dias úteis**, porque o DJEN às vezes entrega publicações com atraso; assim uma diferença de ontem que entrar hoje sai sozinha da lista.
- Buscas manuais de prova (como as de hoje) também atualizam a comparação.

## Regra do veredito

Proposta inicial: um termo fica como **Pode sair** depois de **10 dias úteis seguidos** sem perda real. O número fica em um campo da própria tela, para o administrador ajustar.

## Pontos de atenção

- Hoje a Teste tem **14 dos 39 termos do Kurier ligados**. A rotina só consegue dar certeza sobre esses 14; os outros 25 aparecem como **Sem base** até serem ligados. Ligar mais termos não faz parte deste plano.
- Publicações de diários estaduais e cadernos fora do DJEN vão continuar aparecendo como **Depende do Kurier**. A tela mostra o volume para o escritório decidir se abre mão delas.
- A comparação só lê os dados. Não altera publicações, termos, tribunais nem nada de outras coordenações.
- A tela só aparece para a equipe depois de publicar.

## Etapas

1. Criar o local onde ficam gravados os resultados de cada dia e as diferenças linha a linha, com acesso só para administradores.
2. Criar a rotina de comparação, com as mesmas regras de classificação usadas na planilha de 29/12.
3. Ligar a rotina à verificação pós-busca existente, limitada a dias úteis.
4. Gerar a comparação dos dias já conferidos (17, 18 e 21/12) e validar que os totais batem com a planilha versão 3 (3.947 registros, 3.824 com mesmo ID, 3 ainda não capturadas).
5. Construir a tela com as abas, filtros, conferência manual e o botão da planilha.
6. Testes das regras de classificação e do veredito; atualização do manual.

## Detalhes técnicos

- Tabelas novas: `comparacoes_kurier_teste` (uma linha por data de disponibilização: totais em JSON, `atualizado_em`, origem do disparo) e `comparacoes_kurier_teste_itens` (data, termo, tribunal, processo, `id_djen`, `id_kurier`, `categoria`, `motivo`, `acao_sugerida`, `conferencia_manual`, `observacao`, `conferido_por`). RLS: leitura e conferência manual só para `admin` via `user_roles`; GRANT para `authenticated` e `service_role`.
- Função `gerar_comparacao_kurier_teste(p_data date)` (SECURITY DEFINER, sem EXECUTE para `anon`/`authenticated`): lado Kurier = `publicacoes_djen` com `fonte = 'kurier'` cujo termo é um dos termos ativos da Teste (`c0bfa925-…`), deduplicado por termo × `id_kurier`; lado Teste = publicações da coordenação Teste na mesma `data_disponibilizacao`. Categorias, nesta ordem: mesmo `id_djen`; mesmo processo e mesmo `hash_conteudo`/cabeçalho normalizado (aproximado confirmado); mesmo processo com texto diferente (aproximado não confirmado); capturado sob outro termo; tribunal sem sufixo DJEN (fora do DJEN); termo ausente de texto, partes e advogados (não consta); restante = ainda não capturada. Upsert por (data, termo, `id_kurier`), preservando os campos de conferência manual.
- RPC `atualizar_comparacao_kurier_teste(p_de, p_ate)` para o botão **Atualizar agora**, com verificação de admin dentro da função.
- Disparo: acrescentar uma chamada em `pos_djen_servidor_gerar_tst()` (cron `pos-djen-servidor-gerar-tst`, já existente, a cada 15 min), executada quando houver `execucoes_servidor` ou `kurier_execucoes` finalizada nos últimos 16 minutos e o dia em Brasília for de segunda a sexta; bloco próprio com `EXCEPTION` para não afetar Pautas/Distribuição.
- Frontend: `src/pages/ComparacaoKurierTeste.tsx`, rota `/comparacao-kurier-teste` com `AdminRoute`, item em `menuItems.ts` (`adminOnly`); hook `useComparacaoKurierTeste`; regras puras de veredito em `src/lib/comparacaoKurierTeste.ts` com testes `node:test`; planilha por `xlsx` com datas `DD/MM/YYYY`; limite do veredito gravado nas configurações já existentes do monitoramento da Teste.
- Sem alteração no motor da Hostinger.

## Ideias opcionais

- Aviso por e-mail ao administrador quando surgir uma perda real nova.
- Estender a mesma comparação a outras coordenações quando os termos delas forem migrados.
