# IA pessoal do advogado (conector por chave de API)

## O que muda para a equipe

- O Gemini do escritório continua sendo o padrão de todos. Quem não fizer nada não percebe diferença.
- Em **Minha conta** (painel lateral direito, junto de Meu Perfil, Alterar Senha e Notificações) entra a seção **Inteligência artificial**, com duas opções:
  - **Gemini do escritório** (padrão)
  - **Minha IA pessoal**: o advogado escolhe o fornecedor (Google Gemini, OpenAI/ChatGPT ou Anthropic/Claude), cola a chave de API dele e escolhe o modelo.
- Ao salvar, o sistema testa a chave na hora. Chave inválida ou sem saldo não é gravada, e o motivo aparece na tela.
- Depois de salva, a chave nunca mais é mostrada: aparecem só o fornecedor, o modelo e os quatro últimos caracteres, com os botões **Testar**, **Trocar chave** e **Remover**.
- A escolha vale para todas as funções de IA que o próprio advogado aciona: jurisprudência (TST e demais tribunais), análise de publicações, resumos, análise de documentos e prazos, peças jurídicas, formulários preenchidos por IA, conversa com o repositório e os demais assistentes.
- Nas telas de IA aparece um aviso discreto dizendo qual IA respondeu ("Gemini do escritório" ou "Sua IA pessoal: Claude").
- O consumo da IA pessoal fica na conta do advogado e não entra nos custos de IA do escritório.

## Regras de funcionamento

1. **Rotinas automáticas continuam no Gemini do escritório.** Resumos agendados, classificações em lote e qualquer tarefa que roda sem uma pessoa acionando nunca usam a chave de ninguém.
2. **Sem troca silenciosa.** Se a IA pessoal falhar (chave revogada, sem saldo, limite atingido), a tela mostra o motivo e oferece voltar para o Gemini do escritório. O sistema não gasta a cota do escritório por conta própria.
3. **Aviso de sigilo na ativação.** Antes de ativar, o advogado confirma que os textos enviados (publicações, documentos, dados de processos) passam a ser processados pela conta dele no fornecedor escolhido.
4. **Arquivos anexos.** Onde a função envia PDF ou imagem e o fornecedor escolhido não aceitar aquele formato, a tela avisa e oferece usar o Gemini do escritório só naquela operação.
5. **Cada um mexe só na própria chave.** Nem administradores veem ou usam a chave de outra pessoa.

## Etapas

1. **Guarda da chave**: criar o registro da IA pessoal por usuário, com a chave cifrada, e a chave de cifragem própria deste recurso.
2. **Serviço de configuração**: salvar (testando antes), testar, trocar, remover e alternar entre escritório e pessoal.
3. **Ponto único de escolha**: o módulo compartilhado de IA passa a decidir, a cada pedido, entre o Gemini do escritório e a IA pessoal de quem pediu.
4. **Adaptadores** para OpenAI e Anthropic, além do Gemini com chave pessoal.
5. **Ajuste das duas funções de jurisprudência**, que hoje não informam ao módulo quem fez o pedido.
6. **Tela**: seção Inteligência artificial em Minha conta e o aviso de qual IA respondeu.
7. **Registro de uso**: marcar cada chamada como "escritório" ou "pessoal", com o fornecedor, e separar isso nos relatórios de custo.
8. **Testes, implantação das funções, manuais, versão 10.5.57** e registro da regra na memória e no AGENTS.md.

## Detalhes técnicos

**Estado atual conferido**
- 19 funções de IA chamam `geminiChatCompletionsFetch` em `supabase/functions/_shared/gemini-openai-compat.ts`; nenhuma outra função chama o Gemini diretamente. O módulo recebe o pedido no formato OpenAI (messages, tools, response_format) e converte para o Gemini.
- 17 delas passam `authHeader` em `_ai_usage`; `jurisprudencia-tribunais/ia.ts` e `jurisprudencia-tst/index.ts` passam `_ai_usage` sem `authHeader`.
- `ai-usage-logger.ts` apenas decodifica o JWT, sem verificar a assinatura; isso serve para registro, não para escolher credencial.
- O cofre (`cofre-senhas`) já cifra senhas com AES-GCM usando `COFRE_ENCRYPTION_KEY`.
- A área "Minha conta" é um painel lateral em `src/components/layout/Header.tsx`.

**Banco (migração)**
- Tabela `ia_pessoal_usuario`: `user_id` (PK, referencia auth.users, on delete cascade), `fornecedor` (`gemini` | `openai` | `anthropic`), `modelo`, `chave_cifrada`, `chave_final` (4 últimos caracteres), `ativo`, `aceite_sigilo_em`, `testado_em`, `ultimo_erro`, `created_at`, `updated_at`.
- RLS ligada, sem política e sem GRANT para `anon`/`authenticated`; GRANT só para `service_role`. O navegador nunca lê a tabela.
- `ai_usage_logs`: colunas `origem_credencial` (`escritorio` | `pessoal`, padrão `escritorio`) e `fornecedor`. Custos de linhas `pessoal` ficam fora dos totais do escritório.

**Segredo**
- `IA_PESSOAL_ENCRYPTION_KEY`, gerado com `generate_secret` (64 caracteres), separado do cofre para que a troca de uma chave não afete a outra.

**Função `ia-pessoal`** (JWT verificado no código com `getUser`, Zod na entrada)
- `status`: devolve fornecedor, modelo, `chave_final`, `ativo`, `testado_em`, `ultimo_erro`; nunca a chave.
- `salvar`: valida formato, faz uma chamada mínima ao fornecedor, cifra (AES-GCM, IV aleatório) e grava; exige o aceite de sigilo.
- `testar`, `alternar` (ativo sim/não), `remover` (apaga a linha).
- `modelos`: lista curta de modelos por fornecedor, mantida em `_shared/ia-pessoal-modelos.ts`.

**Módulo compartilhado**
- Novo `_shared/ia-pessoal.ts`: `resolverCredencialIa(authHeader)` verifica o token com `getUser`, ignora chamadas com credencial de serviço ou token de cron, lê `ia_pessoal_usuario` e decifra. Resultado guardado em memória por 60 s por usuário.
- `geminiChatCompletionsFetch` passa a ser a porta única: sem IA pessoal ativa, segue exatamente o caminho atual; com IA pessoal, despacha para o adaptador e devolve a resposta no mesmo formato OpenAI que as funções já esperam.
- Adaptadores em `_shared/ia-provedores/`: `openai.ts` (repassa o corpo, removendo `_ai_usage`), `anthropic.ts` (system separado, tools → `input_schema`, `tool_use` → `tool_calls`, JSON estruturado por ferramenta forçada), `gemini.ts` (mesma conversão atual, com a chave pessoal e `esquemaParaGemini`).
- Mapa de modelos: pedidos "flash" e "pro" das funções viram o modelo rápido e o modelo avançado escolhidos pelo advogado.
- Erros 401/402/403/429 do fornecedor viram mensagens em português com o campo `ia_pessoal: true`, lidas na tela por `motivoFalhaFuncao`.
- A chave nunca vai para logs, respostas de erro ou `ai_usage_logs.metadata`.

**Tela**
- `src/components/layout/MinhaIaDialog.tsx` como quarta seção do painel de Minha conta; hook `useIaPessoal` (status, salvar, testar, alternar, remover) com `await invalidateQueries` antes de fechar.
- Componente `SeloIaUsada` nas telas de IA, alimentado pelo status do hook.
- `motivoFalhaFuncao` ganha o botão "Usar o Gemini do escritório" quando o erro vier marcado como `ia_pessoal`.

**Testes**
- Deno: cifragem ida e volta; resolução de credencial (sem login, serviço, usuário sem IA pessoal, usuário com IA ativa); conversões OpenAI e Anthropic com tools e JSON estruturado; garantia de que a chave não aparece em respostas de erro.
- Tela: seção de Minha conta com chave válida, inválida e remoção.
- Conferência manual após implantar: uma pergunta na Jurisprudência com cada fornecedor, usando uma chave real fornecida pelo usuário.

**Pontos de atenção**
- Cache e histórico de respostas de IA da jurisprudência: respostas geradas com IA pessoal ficam só no histórico do próprio usuário e não alimentam cache compartilhado.
- Funções com `verify_jwt` variado em `supabase/config.toml` não mudam; a verificação de identidade para a credencial pessoal é feita dentro do módulo.

## Ideias opcionais

- Chave geral do administrador para desligar a IA pessoal no escritório inteiro ou por coordenação.
- OpenRouter como quarto fornecedor (uma chave para vários modelos).
- Painel pessoal de consumo ("quanto usei da minha IA neste mês").
- Permitir que o advogado escolha a IA pessoal só para algumas funções, e não para todas.
