# Separar na Auditoria as alterações do próprio processo

## O que muda para a equipe
Na aba **Auditoria** da ficha do processo, a lista passa a ter duas abas no topo:

- **Alterações do processo** (abre primeiro): só mudanças da pasta em si, como situação, encerramento, motivo de encerramento, reativação, responsáveis e demais campos do processo.
- **Atividades e documentos**: tudo que hoje aparece misturado (tarefas, prazos, eventos, audiências e documentos ligados ao processo).

Cada aba mostra quantos registros tem, por exemplo "Alterações do processo (4)" e "Atividades e documentos (60)".

Na aba do processo, as linhas de **encerramento** e **reativação** ganham destaque: aparecem "Encerrado por <nome> em <data e hora>" e o motivo, sem precisar abrir o detalhe.

No caso da Dra. Janaina (0001095-15.2025.5.23.0005), o encerramento de 16/10/2026 às 09h58 passa a aparecer logo na primeira aba.

## O que não muda
- Nenhum dado é alterado e nada no banco muda.
- Continua sem acesso quem hoje não pode ver a Auditoria.
- Filtros de ação e a busca continuam valendo dentro de cada aba.
- A tela geral de Auditoria do menu fica como está.

## Detalhes técnicos
- Só em `src/components/processos/ProcessoAuditoriaTab.tsx`.
- Separação por `tipo_item === "processo"` nos registros já carregados de `auditoria_tarefas`; sem consultas novas.
- Abas com o `Tabs` do shadcn; o seletor "Tipo de item" passa a listar só os tipos de atividade na segunda aba e some na primeira.
- Destaque: quando `campos_alterados` tem `status` indo para `encerrado` (ou `acao = processo_reativado`), mostrar resumo com usuário, data/hora em BRT e `motivo_encerramento`.
- Conferência no navegador abrindo a Auditoria de um processo com registros dos dois tipos.
