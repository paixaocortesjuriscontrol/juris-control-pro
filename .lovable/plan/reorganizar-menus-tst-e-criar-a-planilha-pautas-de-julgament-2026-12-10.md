# Reorganizar menus TST e criar a planilha "Pautas de julgamento 2026"

## O que muda para a equipe
- **Prazos TST**: passa a ter as duas planilhas, Equipe Dra. Tatiana e Equipe Dra. Priscila, com o seletor entre elas (como era antes da separação de menus). Tudo o que já existe nelas continua igual: cores, linha entre dias, upload da planilha da equipe, botão "Pautas encontradas pelo sistema", divisão automática entre equipes.
- **Pautas de Julgamento TST**: passa a mostrar a nova planilha, no formato do arquivo anexado (Pautas_de_julgamento_2026.xlsx):
  - uma aba por semana de julgamento ("1. 02.02 a 06.02", "2. 09.02 a 13.02"...), com as semanas no topo para navegar;
  - as 31 colunas originais, na mesma ordem e larguras: Equipe, Advogado Interno, Dossiê, Número do Processo, Reclamante, Reclamada, Parte Recorrente, Tipo de Recurso, Data do Julgamento, Horário, Virtual/Telepresencial/Híbrido, Link de Acesso, Órgão, Relator, Matéria/Aparelhamento/Chance de Êxito (reclamante e banco), Honra, Decisão, Sustentação Oral, Desistência do Recurso, Mídia Negativa, Entrega de Memoriais, Solicitação de Providências Banco, Solicitação Rosa Oliveira, Comentários do Advogado Interno, Retorno/Esclarecimentos Centralizados, Resultado/Próxima Sessão;
  - edição direto na célula, download no mesmo formato, linhas do sistema em azul claro e botão "Pautas encontradas pelo sistema" sempre visível;
  - botão "Atualizar com a planilha" para carregar o arquivo completo (40 semanas, cerca de 1.900 linhas), com painel lateral de confirmação.
- **Alimentação automática**: depois de cada execução do DJEN Servidor, cada pauta de julgamento do TST encontrada entra **na planilha nova** e **também** na planilha da equipe certa (Tatiana ou Priscila) do Prazos TST, pela regra de divisão que já existe. Sem duplicar: se o processo já está na semana, a linha é completada, nunca sobrescrita.

## Ordem de trabalho
1. Criar o conjunto de dados da planilha nova ("geral") separado das planilhas das equipes, com as colunas que faltam.
2. Montar a grade e as abas por semana da planilha nova, reaproveitando a grade atual.
3. Importar o arquivo anexado nela (substituindo só linhas vindas de planilha, preservando as do sistema).
4. Ajustar a rotina pós-DJEN Servidor para gravar a pauta nos dois lugares.
5. Mudar os menus: Pautas de Julgamento TST → planilha nova; Prazos TST → Tatiana e Priscila com seletor.
6. Testes da importação e da gravação dupla; conferir a tela logado.

## Detalhes técnicos
- `pautas_tst.planilha_equipe` ganha o valor `geral`; novas colunas de texto para as que não existem (matéria/aparelhamento/chance de êxito por recorrente, honra, decisão, sustentação oral, desistência, mídia negativa, memoriais, providências banco, solicitação Rosa Oliveira, comentários, retorno centralizado, resultado/próxima sessão). Grants mantidos; backup antes de qualquer carga.
- `abasDaEquipe`/`colunasDaAba(aba,'geral')` em `planilhaPautas.ts` com o modelo `MODELO_GERAL`; aba = semana derivada de `data_julgamento` (seg–sex), como no arquivo.
- Novo leitor `importarPlanilhaGeral.ts` usando `escopoUploadPautas` (equipe `geral`, `origem = planilha`).
- `gerar_pautas_tst_auto`/trigger `trg_pautas_tst_padrao`: no insert `djen_auto`, gera duas linhas (uma `geral`, uma pela `equipe_da_pauta`), deduplicadas por processo + data de julgamento + equipe. Avaliar status de cada cópia separadamente.
- Rotas: `/pautas-julgamento` → equipe `geral`; `/prazos-tst` → seletor tatiana/priscila (`?equipe=`). Atualizar AGENTS.md de pautas-tst e a memória da divisão.
