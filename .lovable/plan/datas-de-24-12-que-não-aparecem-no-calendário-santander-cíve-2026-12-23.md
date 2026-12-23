# Datas de 24/12 que não aparecem no calendário (Santander Cível)

## O que a conferência dos 18 processos mostrou

Conferi no banco, em 23/12/2026 às 20h30 (Brasília), as atividades abertas dos 18 processos e o histórico de datas desde 20/12.

| Situação gravada agora | Processos |
|---|---|
| Em 24/12 (4) | 1013935-61.2026.8.13.0707 (Defesa, já estava em 24/12 desde 09/12), 0833623-46.2026.8.19.0021 (Defesa, 28/12 → 24/12 às 19h35), 1205304-59.2026.8.13.0024 (Defesa, 28/12 → 24/12 às 20h25), 0227438-28.2025.8.05.0001 (Agravo Interno, 06/01 → 24/12 às 19h46) |
| Em 28/12, sem nenhuma gravação para 24/12 (7) | 0042263-55.2026.8.16.0021, 0804815-16.2026.8.19.0026, 6002420-36.2026.8.16.0035 (Defesas levadas de 21/01 para 28/12 em 21/12 às 19h45); 0244275-27.2026.8.05.0001 e 0380294-77.2026.8.04.1000 (Defesas, 23/12 → 28/12 em 22/12); 4015210-19.2026.8.26.0032 (Defesa, 22/12 → 28/12 em 23/12 às 15h14); 0809143-05.2023.8.19.0087 (Apelação e Of. Provisória, 23/12 → 28/12 em 22/12) |
| Em 23/12 (5) | 0000487-35.2026.8.17.3000, 0104146-50.2026.8.17.2001, 3000415-90.2026.8.19.0041 (Defesa + AGI); 5158959-56.2026.8.24.0930 (Apresentação de Docs); 0800999-39.2026.8.10.0038 (Of. Provisória) |
| Em janeiro (2) | 4039522-49.2026.8.26.0100 (04/01), 1001054-75.2026.8.13.0570 (31/12 e 05/01) |

Todas as alterações são da conta da Giovanna Campana. Em nenhum dos 18 existe gravação para 24/12 que depois tenha sido trocada por 28/12. Não há registro de erro nas tentativas dela.

## Duas causas confirmadas no código

1. O botão Salvar não grava quando a data muda: abre "Confirme as datas" e só grava no segundo clique. Sem esse clique a data antiga permanece, sem aviso (na versão publicada). Isso explica os 7 processos que seguem em 28/12 sem nenhuma tentativa registrada.
2. O calendário não é atualizado depois de salvar pela ficha do prazo ou da tarefa. A rotina que renova as telas usa um nome antigo da agenda (`agenda-unificada-infinite-v1`), e o calendário usa `agenda-unificada-infinite-v2`. O calendário já aberto continua mostrando os dados antigos (até 5 minutos na mesma aba; em outra aba, até recarregar a página). Isso explica os 4 que estão gravados em 24/12 e não aparecem para ela.

## O que será feito

1. Salvar grava no primeiro clique nas fichas de Prazo, Tarefa e Ata, sem a etapa "Confirme as datas". A mensagem de sucesso continua mostrando as datas gravadas ("Salvo: limite 24/12/2026, fatal 24/12/2026"). O aviso ao fechar permanece apenas quando houver alteração realmente não salva.
2. Calendário, lista e Minhas Responsabilidades passam a ser renovados logo após salvar pela ficha, usando o nome atual da agenda em um único lugar.
3. Ao voltar para a aba do Painel depois de trabalhar em outra aba, a agenda é conferida de novo quando os dados tiverem mais de 1 minuto.
4. Planilha de conferência com os 18 processos: atividade, data atual, última alteração e o que falta levar para 24/12.
5. Versão 10.5.91, com testes e verificação no navegador com dados simulados: alterar 28/12 → 24/12, um clique em Salvar, e o item aparecer no dia 24 do calendário sem recarregar.

Nenhuma data será alterada por mim. As 7 atividades em 28/12 (e as demais fora de 24/12) ficam para a Giovanna regravar depois da publicação, ou você me autoriza a levá-las para 24/12 com backup.

## Detalhes técnicos

- `src/lib/invalidarItensAgenda.ts`: trocar a chave fixa por `AGENDA_INFINITE_QUERY_KEY`; teste que falha se a chave da agenda ao vivo não estiver na lista.
- `src/components/delegacao/NovaTarefaDialog.tsx` (linhas 980 e 1145): usar a mesma constante.
- `src/components/prazos/PrazoDialog.tsx` e `NovaTarefaDialog.tsx`: remover o estado de confirmação e `ConfirmacaoDatasAlerta` do fluxo de salvar; `useAvisoDatasNaoSalvas` segue só para fechamento com alteração pendente.
- `useAgendaUnificadaPaginated`: revalidar ao focar a janela quando `persistir` estiver ligado e os dados tiverem mais de 60 s (sem ligar `refetchOnWindowFocus` global).
- Sem migração e sem mudança no Supabase.
- Publicação necessária para a equipe ver.
