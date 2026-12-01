# Modo Lista abrir a mesma ficha completa do modo Agenda

## Causa confirmada
No Painel de Controle, a Lista (e os modos Kanban, Atividades e Equipe) chamam `handleItemClick`, que abre o **formulário de edição** (painel menor, igual ao print). O modo Agenda usa `abrirItemCalendario`, que abre a **ficha completa** (cabeçalho colorido, abas Atividade, Processo vinculado, Publicações, Workflow, Documentos).

## O que muda
- Clicar numa atividade na Lista, Kanban, Atividades e Equipe passa a abrir a ficha completa, exatamente como na Agenda.
- A edição continua disponível dentro da ficha completa (edição direta, como já ocorre na Agenda).
- Nada muda nos dados nem no banco.

## Detalhes técnicos
- `src/pages/PainelControle.tsx`: trocar `handleItemClick` por `abrirItemCalendario` (ou fazer `handleItemClick` chamar `abrirItemCalendario`) nos `onItemClick` das visões em ~linhas 3466–3511.
- Verificar outros chamadores de `handleItemClick`/`handleEditItem` que dependem do formulário (ex.: botão Editar explícito) e mantê-los.
- Conferir build após a alteração; precisa publicar para valer no endereço oficial.
