# Saneamento da carteira: tela própria em Processos e Casos, com resultado gravado

## O que existe hoje (conferido)

- O saneamento é um botão dentro de Monitoração > DJEN Servidor > aba Acompanhamento Especial, e abre um painel lateral estreito.
- O relatório fica só na tela: ao fechar o painel, ele se perde. Não há lista de saneamentos anteriores.
- O servidor grava cada lote de consulta em um registro técnico de execução, sem ligar os lotes de um mesmo saneamento, sem a coordenação e sem os nomes dos campos divergentes. Esse registro pode ser lido por qualquer pessoa logada, de qualquer coordenação.
- Há 6 execuções manuais gravadas (4 delas hoje), entre elas as do processo 0031324-59.2008.8.08.0024.

## O que muda para a equipe

### 1. Lugar novo: Processos e Casos > Saneamento da carteira

- Botão "Saneamento da carteira" na barra de Processos e Casos, abrindo uma página própria (com Voltar), no mesmo padrão da gestão de coordenação.
- Na aba Acompanhamento Especial da Monitoração, o botão antigo vira um atalho para essa página, para ninguém se perder.

### 2. A página, em três partes

```text
+--------------------------------------------------------------+
| Saneamento da carteira            [Coordenação v] [Novo]     |
+--------------------------------------------------------------+
| Histórico                                                    |
| Data/hora | Quem fez | Processos | Com novidade | Diverg. |..|
| 18/12 14h30 | Fulano |     3     |      0       |   14    |  |
+--------------------------------------------------------------+
| Relatório do saneamento selecionado                          |
| [Consultados] [Com novidade] [Divergências] [Falhas] ...     |
| Processo | Partes | Situação | Mov. vistas | Novas | Diverg. |
| 0031324-59... | VALE x ... | Sem novidade | 245 | 0 | 8  [>]  |
|   > classe, assunto, matéria, natureza, fase, ...            |
| [Filtrar por situação]              [Baixar planilha]        |
+--------------------------------------------------------------+
```

- **Novo saneamento**: escolha da coordenação e dos processos em Acompanhamento Especial (busca por número ou parte, marcar todos), com o mesmo aviso de custo e de tribunais superiores que já existe, e barra de progresso com Parar.
- **Relatório**: cartões de totais e uma linha por processo com situação (com novidade, sem novidade, sem dados, falha, já em consulta, não consultado), movimentações vistas e novas, partes atualizadas, campos preenchidos, quantidade e **nomes dos campos divergentes**, resumo da IA quando houver, motivo da falha, e link para a ficha do processo. Filtro por situação e planilha para baixar (datas em DD/MM/AAAA).
- **Histórico**: todos os saneamentos da coordenação, com data e hora de Brasília, quem fez, totais e situação (concluído, interrompido, com falhas). Clicar reabre o relatório completo a qualquer momento.

### 3. Gravação sempre organizada

- Cada saneamento ganha um registro próprio (coordenação, quem iniciou, início e fim, totais) e um registro por processo com o resultado detalhado, gravados pelo servidor a cada lote. Fechar a página ou cair a internet não perde nada.
- Saneamento interrompido fica marcado como "interrompido", com os processos restantes como "não consultado". Ele só continua se alguém clicar em "Continuar" — nada é retomado sozinho.
- Leitura restrita aos membros da coordenação do saneamento (e administradores), respeitando o isolamento por coordenação.
- Os saneamentos já feitos (os 6 registros manuais existentes) entram no histórico, com o que o registro técnico guardou.

### 4. Na ficha do processo

- No bloco de Acompanhamento Especial da ficha, uma linha "Último saneamento: data, quem fez, resultado", com link para o relatório.

## Fora deste pedido

- A regra de consulta, o custo, a fila automática e o resumo com IA não mudam.
- Nenhum prazo ou tarefa é criado pelo saneamento.

## Detalhes técnicos

- Migração: tabelas `saneamentos_carteira` (cabeçalho e totais) e `saneamentos_carteira_itens` (um por processo, com `campos_divergentes text[]`, contagens, `situacao`, `erro`, `resumo_ia`, `execucao_id`), com GRANTs, RLS de leitura por `membros_coordenacao`/admin via `user_roles`, escrita só pelo servidor. Função `iniciar_saneamento_carteira(coordenacao_id, processo_ids)` (DEFINER, valida acesso) que cria o cabeçalho e os itens como "não consultado". Carga dos registros antigos a partir de `execucoes_acompanhamento_especial` com `detalhes.tipo = 'saneamento'`.
- `judit-acompanhamento-especial`: recebe `saneamento_id`, grava o resultado de cada processo no item correspondente, devolve os nomes dos campos divergentes vindos da sincronização e atualiza os totais; fecha o cabeçalho quando não restar item pendente.
- Front: página `src/pages/SaneamentoCarteira.tsx` na rota `/processos/saneamento`; componentes de seleção, relatório e histórico em `src/components/processos/saneamento/`; `SaneamentoCarteiraAcompanhamento.tsx` atual é substituído pelo atalho; `montarRelatorioSaneamento` passa a ler os itens gravados.
- Testes: classificação da situação de cada processo e soma dos totais a partir dos itens gravados; retomada só por ação explícita.
- Versão, capítulo do manual e nota no `AGENTS.md` da função.
- Conferência na tela logado continua dependendo de vocês, porque o Lovable não consegue criar sessão neste projeto.

## Ideias opcionais

- Aviso por e-mail ao terminar um saneamento grande.
- Botão para iniciar o saneamento a partir dos processos marcados na lista de Processos e Casos.
