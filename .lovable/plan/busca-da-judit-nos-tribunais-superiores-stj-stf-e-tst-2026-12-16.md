# Busca da Judit nos tribunais superiores (STJ, STF e TST)

## O problema
O processo 0067101-15.2024.8.19.0000 está no STJ, mas o botão Judit e o Acompanhamento Especial só trouxeram o TJRJ. A Judit só procura nos tribunais superiores quando o sistema pede isso expressamente, e hoje nenhuma consulta do Juris Control pede.

## O que vai mudar para a equipe

### 1. Botão "Buscar nos tribunais superiores" na ficha do processo
- Fica ao lado do botão Judit, como comando separado. O botão Judit comum continua igual e sem custo extra.
- Antes de consultar, abre uma confirmação avisando que essa busca custa 30% a mais que a consulta comum.
- A consulta é sempre nova (não usa a cópia guardada).
- Quando a Judit devolver mais de uma instância, a ficha mostra na capa a mais alta (STJ/STF/TST) e mantém as demais visíveis na aba Análise Judit, com o tribunal de cada uma.
- Quando a Judit devolver apenas o número do processo no tribunal superior, a ficha mostra esse número e um botão "Consultar dados completos" (nova consulta, com confirmação de custo).
- Nenhum campo já preenchido pelo advogado é apagado; só os campos da capa vindos da Judit são atualizados.

### 2. Opção no Acompanhamento Especial
- Nova opção por processo: "Verificar também nos tribunais superiores", desligada por padrão, ao lado da opção de anexos que já existe.
- Aparece nos três lugares onde o acompanhamento é ligado: ficha do processo, cadastro do acompanhamento e painel do acompanhamento.
- Ao ligar, o aviso de custo (30% a mais em cada verificação) aparece antes de salvar.
- Com a opção ligada, cada verificação automática pede a busca superior. Andamentos novos de qualquer instância geram o aviso normal, com o nome do tribunal.
- Conforme sua escolha: quando a busca superior encontrar apenas um novo número no STJ, STF ou TST, o acompanhamento consulta os dados completos desse número automaticamente (outra cobrança). Para não repetir gasto, o número encontrado fica gravado no processo e as verificações seguintes consultam os dois números, sem redescobrir.
- Processos sem a opção ligada continuam exatamente como hoje.

### 3. Controle de gasto
- Cada consulta superior fica registrada no histórico da Judit com a marca "tribunais superiores", para aparecer separada no consumo da franquia de R$ 3.000.
- Processos relacionados consultados pelo acompanhamento também ficam registrados, ligados ao processo de origem.

### 4. Correção encontrada na investigação
- O botão registrou "atualização forçada" mas mostrou a cópia guardada. O registro passará a dizer a verdade: "cópia guardada" ou "consulta nova".

## Fora do escopo
- Consultas em massa (Dados Benner, pautas, importações) não pedem busca superior.
- Nenhuma consulta paga é feita ao publicar; só quando alguém clicar ou quando a opção for ligada num processo.

## Detalhes técnicos
- Parâmetro Judit: `search_params.should_search_superior_instances = true` no POST `/requests` (`search_type: lawsuit_cnj`, `cache_ttl_in_days: 0`).
- `busca-judit-processos-e-casos` e `judit-processo-interno`: aceitar `tribunais_superiores: true` no corpo (validado), repassar o parâmetro e devolver todas as instâncias de `page_data` mais `related_lawsuits`.
- Seleção de instância: novo helper compartilhado em `_shared/` que, só quando a busca superior foi pedida, prefere STF > STJ > TST > maior `instance`; sem o pedido, mantém `selecionarMelhorInstancia` (mais andamentos) para não mudar o comportamento atual. Teste Deno cobrindo: só TJ; TJ + STJ; apenas número relacionado.
- Migração: `processos.acompanhamento_tribunais_superiores boolean not null default false` e `processos.numeros_tribunais_superiores jsonb not null default '[]'` (números relacionados já descobertos, com tribunal e data). Sem mudança de RLS.
- `judit-acompanhamento-especial`: `juditCrawler` recebe a opção; com ela ligada, percorre todas as instâncias para detectar andamento novo e, se vier só `related_lawsuits` de tribunal superior, consulta esse CNJ (uma vez por verificação, limite de 3 relacionados por processo) e grava em `numeros_tribunais_superiores`.
- `judit_logs`: gravar `tribunais_superiores` e `origem_dado` (crawler/cache) nos metadados já existentes, sem coluna nova se o campo JSON atual comportar; caso contrário, uma coluna booleana.
- Tela: `ProcessoVisaoGeralForm.tsx` (botão + confirmação), `ProcessoJuditTab.tsx` (instâncias), `AcompanhamentoEspecialToggle.tsx`, `CadastroAcompanhamentoEspecial.tsx`, `AcompanhamentoEspecialPanel.tsx` (opção).
- Manuais e versão atualizados; regra registrada no AGENTS.md.
- Conferência: testes do servidor com respostas simuladas e teste de tela. Uma consulta real ao processo 0067101-15.2024.8.19.0000 só será feita se você autorizar, por ser paga.
