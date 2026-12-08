# Terminar a desvinculação dos processos GOL da Coordenação Dra. Janaina Catunda

## Situação atual (conferida no banco, 256 processos da planilha)
- Todos os 256 existem e todos já estão ligados à Coordenação GOL.
- 123 já têm a Coordenação GOL como principal (parte que a Dra. Janaina já fez).
- 132 ainda têm a Coordenação Dra. Janaina como principal.
- 130 ainda têm a Coordenação Dra. Janaina na lista de coordenações responsáveis.
- Atividades desses processos ainda na coordenação dela: 2.241 tarefas/prazos, 140 audiências e 3 eventos.

## O que será feito
1. Backup de todos os registros que vão mudar (processos, ligações de coordenação e, se escolhido, atividades), em tabela própria com data de hoje.
2. Nos 132 processos com a Dra. Janaina como principal: trocar a coordenação principal para Coordenação GOL.
3. Retirar a Coordenação Dra. Janaina da lista de coordenações responsáveis desses 256 processos (130 ligações).
4. Atividades (tarefas, prazos, audiências, eventos) desses processos: conforme a resposta da pergunta — mover para a Coordenação GOL ou deixar como estão.
5. Nada é apagado: responsáveis e envolvidos das atividades continuam os mesmos; outros processos da Dra. Janaina não são tocados.
6. Conferência final: 0 processos da planilha restando na coordenação dela, com contagem antes/depois.

## Detalhes técnicos
- Coordenação Dra. Janaina: 9d4e11e2-e81f-45ef-a8d4-977ddf371e18; Coordenação GOL: f5a0ac48-7461-49c1-9151-219e570831bd.
- Filtro por `processos.numero` exatamente igual à lista da planilha (256 números).
- `processos.coordenacao_id` atualizado; linhas de `processos_coordenacoes_responsaveis` da coordenação dela removidas após backup.
- Atividades (se escolhido): `tarefas`, `audiencias_detectadas`, `eventos_agenda` com `coordenacao_id` dela e `processo_id` na lista → GOL.
