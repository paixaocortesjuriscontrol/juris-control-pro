# Pesquisa de Jurisprudência do TST

## Objetivo
Uma tela nova, "Jurisprudência TST", onde qualquer usuário conectado pesquisa decisões direto no TST, lê a ementa e o dispositivo, abre o inteiro teor e salva ou exporta o que interessa. A consulta é gratuita e não usa a franquia da Judit.

## O que o usuário vê
1. **Menu:** item "Jurisprudência TST" no grupo de pesquisas/publicações, para quem tem acesso ao sistema (respeitando as permissões de menu por coordenação).
2. **Pesquisa:**
   - Campo de texto livre com as opções "todas as palavras", "qualquer palavra", "expressão exata" e "sem as palavras".
   - Número do processo (CNJ).
   - Tipo: Acórdãos (padrão), Decisões monocráticas, Súmulas, OJs e Precedentes Normativos.
   - Período de publicação e de julgamento, relator, órgão julgador (turma/SDI) e ordenação (mais recentes, relevância, número).
   - As listas de relatores e órgãos julgadores vêm do próprio TST.
3. **Resultados:**
   - Total encontrado e páginas de 20 resultados.
   - Cada cartão mostra o número formatado, a turma, o relator, as datas de julgamento e publicação, a ementa com os termos destacados e o dispositivo recolhível.
4. **Inteiro teor:** o botão "Inteiro teor" abre o texto completo num painel lateral direito, com os termos destacados, e só busca o texto quando alguém clica.
5. **Ações em cada decisão:**
   - Copiar a ementa (com a referência).
   - Gerar Word com ementa, dispositivo e inteiro teor, com links clicáveis.
   - Abrir no site do TST.
   - "Vincular a processo": salva a decisão na ficha de um processo do sistema, na aba de documentos ou anotações.
6. **Exportar selecionados:** marcar várias decisões e gerar um único Word ou uma planilha (número, turma, relator, datas, ementa).
7. **Avisos claros:** quando o TST estiver fora do ar ou mudar o endereço, aparece uma mensagem simples ("O TST não respondeu, tente em alguns minutos") em vez de erro técnico.

## Regras
- Só consulta e leitura: o sistema nunca altera nada no TST.
- Uso moderado: no máximo 1 pesquisa por vez por usuário e páginas de até 100 resultados. Inteiro teor só quando alguém pede.
- Decisões já abertas ficam guardadas por 30 dias, para não repetir a consulta.
- O endereço do TST é descoberto pela configuração pública do próprio site, para se ajustar sozinho se mudar de novo.

## Detalhes técnicos
- **Função de servidor nova** `jurisprudencia-tst` (verify_jwt = true, `npm:@supabase/supabase-js@2`). Ações:
  - `pesquisar`: POST `{base_url}/rest/pesquisa-textual/{inicio}/{tamanho}`, com o corpo no formato do site (ou, e, termoExato, naoContem, tipos, orgao "TST", datas, ministros, orgaosJudicantes, ordenacao).
  - `inteiro_teor`: GET `{base_url}/rest/documentos/{id}`, com o HTML sanitizado no servidor.
  - `listas`: `/rest/ministros` e `/rest/orgaos-judicantes`.
  - `base_url` lido de `https://jurisprudencia.tst.jus.br/config.json` e guardado em memória por 1 hora, com reserva fixa em `jurisprudencia-backend.tst.jus.br`.
  - Tempo limite de 25 s e mensagens de erro amigáveis.
- **Tabela nova** `jurisprudencia_tst_cache`: id_tst, numero_formatado, numero_digitos, tipo, orgao_judicante, relator, dta_julgamento, dta_publicacao, ementa, dispositivo, inteiro_teor_html, buscado_em.
  - GRANT para authenticated (somente leitura) e service_role.
  - RLS de leitura para usuários conectados (dado público).
  - Escrita só pela função.
- **Tabela nova** `processo_jurisprudencias`: processo_id, id_tst, numero_formatado, ementa, observacao, criado_por e coordenação do processo.
  - RLS seguindo o acesso ao processo.
  - GRANT para authenticated e service_role.
- **Tela** `src/pages/JurisprudenciaTst.tsx`, rota `/jurisprudencia-tst` com `ProtectedRoute`, e item no `Sidebar`.
- **Componentes:** `src/components/jurisprudencia/` (FiltrosPesquisa, CartaoDecisao, PainelInteiroTeor).
- **Word:** gerado com a mesma biblioteca e os mesmos helpers do Docs TST (`separarLinks`).
- **Testes** (`node:test`):
  - Montagem do corpo da pesquisa a partir dos filtros.
  - Limpeza do HTML do inteiro teor.
  - Leitura do endereço a partir da configuração, com a reserva fixa.
- **Verificação:** pesquisa real pela função ("horas extras bancário"), abertura de um inteiro teor e geração de um Word.
- **Registro:** regra em AGENTS.md (endereço lido da configuração do TST; inteiro teor sob demanda com cache).

## Fora deste plano
- Precedentes qualificados do Banco Nacional de Precedentes do CNJ (temas de IRR).
- Alertas automáticos de novas decisões sobre um tema.
- Resumo da decisão por IA.
