# Menu lateral em ordem alfabética, por bloco de cor

## Situação atual

O menu lateral tem cinco cores, mas elas aparecem misturadas: há itens amarelos no topo e outros três mais abaixo, itens brancos espalhados entre os azuis, e "Repositório IA" e "Manual Sistema" (azuis) separados do restante do bloco azul. Dentro de cada cor não há ordem alfabética.

## Como vai ficar

Os blocos ficam na sequência em que as cores já aparecem hoje, cada um inteiro e em ordem alfabética (ignorando acentos e maiúsculas). Nenhum item muda de cor, de nome, de endereço ou de permissão.

```text
AMARELO
  Análise DJEN
  Comparar DJEN
  Etiquetas
  Minhas responsabilidades
  Monitoramento
  Painel de Controle
  Processos e Casos
  Termos DJEN

BRANCO
  Assistente IA
  Assuntos
  Banco de Teses
  Clientes
  Config. Notificações
  Coordenações
  Documentos
  Envio em lote de processos
  Indicadores
  Inteligência Jurídica
  Minhas credenciais PJe
  Modelos de checklist
  Modelos de tarefas
  Ranking Atendimento
  Reatribuir Processos
  Rel. Auditoria
  Workflow

AZUL
  Admin. TST
  Compara Docs TST
  Distribuição TST
  Jurisprudência — Demais Tribunais
  Jurisprudência TST
  Manual Sistema
  Matérias Benner
  Pautas de Julgamento TST
  Prazos TST
  Remessas Benner
  Repositório IA

ROXO
  Prompt IA (Publicações)
  Prompt IA TST

VERDE
  Análise DJEN Servidor
  Comparação Kurier × Teste
  DJEN Cadernos
  DJEN Local
  DJEN Servidor

ADMINISTRAÇÃO (final do menu, branco)
  Administração
  Auditoria de Itens
  Configurações
  Migração Projuris
  Pool de Proxies DJEN
  Valida Kurier
```

Cada pessoa continua vendo só os itens que o seu perfil permite; a ordem acima vale para os que aparecem.

## Pontos a observar

- "Painel de Controle" deixa de ser o primeiro item e passa a ser o sexto do bloco amarelo, por causa da ordem alfabética. A tela inicial do sistema não muda.
- O bloco Administração continua separado no final, como hoje, porque é a mesma divisão usada na tela de nível de acesso das coordenações.
- A mesma ordem passa a aparecer na lista de menus da tela de nível de acesso.

## Detalhes técnicos

- Reordenar `menuItemsPublicos` e `menuItemsAdmin` em `src/config/menuItems.ts`, sem alterar campos dos itens; `Sidebar.tsx` e `NivelAcessoDialog.tsx` já leem essas listas na ordem em que estão.
- Teste em `src/config/menuItems.test.ts`: cada cor forma um único trecho contínuo e os rótulos de cada trecho estão em ordem `localeCompare("pt-BR", { sensitivity: "base" })`; a lista de caminhos continua a mesma de antes.
- Conferir o menu no navegador, atualizar versão/manual conforme o padrão do projeto.
