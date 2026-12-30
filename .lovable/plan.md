# Menu lateral por blocos de cor, em ordem alfabética

## O que muda

O menu lateral passa a seguir exatamente os blocos que você enviou. Cada item assume a cor do bloco em que está, e dentro de cada bloco a ordem é alfabética (ignorando acentos e maiúsculas). Nomes, endereços das telas e permissões de cada perfil não mudam.

```text
AMARELO
  Análise DJEN
  Minhas responsabilidades
  Monitoramento
  Painel de Controle
  Processos e Casos
  Termos DJEN

BRANCO
  Assuntos
  Clientes
  Config. Notificações
  Coordenações
  Envio em lote de processos
  Etiquetas
  Modelos de checklist
  Modelos de tarefas
  Reatribuir Processos
  Workflow

AZUL
  Admin. TST
  Compara Docs TST
  Distribuição TST
  Matérias Benner
  Pautas de Julgamento TST
  Prazos TST
  Remessas Benner

VERDE
  Indicadores
  Ranking Atendimento
  Rel. Auditoria

ROXO
  Assistente IA
  Banco de Teses
  Documentos
  Inteligência Jurídica
  Jurisprudência — Demais Tribunais
  Jurisprudência TST
  Manual Sistema
  Minhas credenciais PJe
  Prompt IA (Publicações)
  Prompt IA TST
  Repositório IA

ADMINISTRAÇÃO (final do menu, branco)
  Administração
  Análise DJEN Servidor
  Auditoria de Itens
  Comparação Kurier × Teste
  Comparar DJEN
  Configurações
  DJEN Cadernos
  DJEN Local
  DJEN Servidor
  Migração Projuris
  Pool de Proxies DJEN
  Valida Kurier
```

## Diferenças em relação à sua lista

No bloco ROXO, a sua lista trazia "Inteligência Jurídica" depois das duas Jurisprudências e "Manual Sistema" por último. Coloquei os dois na posição alfabética; o restante está igual ao que você enviou.

## Pontos a observar

- Itens que trocam de cor: Etiquetas e Comparar DJEN deixam de ser amarelos; Indicadores, Ranking Atendimento e Rel. Auditoria passam a verde; Jurisprudências, Manual Sistema, Repositório IA, Assistente IA, Banco de Teses, Documentos, Inteligência Jurídica e Minhas credenciais PJe passam a roxo; as telas do DJEN Servidor passam a branco, no bloco Administração.
- "Painel de Controle" passa a ser o quarto item do bloco amarelo. A tela inicial do sistema não muda.
- Cada pessoa continua vendo só os itens que o seu perfil permite, inclusive o perfil de conferência, que mantém acesso a Comparar DJEN.
- A tela de nível de acesso das coordenações mostra os menus na mesma ordem.

## Detalhes técnicos

- Em `src/config/menuItems.ts`, cada item ganha um campo `bloco` (amarelo, branco, azul, verde, roxo, administracao); a cor do texto passa a vir do bloco, substituindo `highlight`/`color` por item. Os itens continuam nas listas `menuItemsPublicos` e `menuItemsAdmin` em que estão hoje, para não alterar as regras de visibilidade (o perfil advogado temporário filtra `menuItemsPublicos`).
- Um helper `ordenarMenu(itens)` no mesmo arquivo ordena pela sequência fixa dos blocos e, dentro do bloco, por `localeCompare("pt-BR", { sensitivity: "base" })`. `Sidebar.tsx` aplica o helper depois dos filtros de permissão; `NivelAcessoDialog.tsx` usa o mesmo helper em cada grupo.
- Teste em `src/config/menuItems.test.ts`: a ordem resultante é igual à lista acima, cada bloco é um trecho contínuo e o conjunto de caminhos permanece o mesmo.
- Conferir o menu no navegador e atualizar versão e manual conforme o padrão do projeto.
