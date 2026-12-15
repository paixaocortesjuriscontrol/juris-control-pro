# DJEN Pautas: aviso de fontes defasadas e pautas sem entrada

## O que já foi conferido (15/12/2026, horário de Brasília)

- A rotina DJEN Pautas roda a cada 5 minutos e as execuções diárias terminam como "concluído" (07/12 a 14/12).
- O aviso vem da verificação diária das 9h, que olha a data do caderno Judiciário publicado pelo próprio DEJT para cada tribunal. Na verificação de 14/12, TST (09/12), TRT6 (07/12), TRT16 (18/11), TRT23 (07/12) e TRT24 (09/12) estavam com edição antiga **na fonte**. Os demais estavam com a edição de 10/12 ou 11/12.
- O e-mail é repetido **todo dia** enquanto o tribunal continua atrasado, porque a regra reenvia quando o aviso do dia ainda não saiu. Por isso parece que sempre chega o mesmo alerta.
- **Ponto mais importante:** a última pauta encontrada automaticamente pelo sistema (DJEN) entrou em **04/12/2026 às 05h30**. Desde então, nenhuma pauta automática nova, mesmo com as rotinas concluindo. Em 03/12 e 04/12 ficaram 17 execuções presas como "executando".

## Plano

1. **Descobrir por que nenhuma pauta automática entra desde 04/12** (primeiro passo, só leitura): conferir as publicações TST capturadas pelo DJEN depois de 04/12, o resultado de cada execução de 07/12 a 14/12 (quantas encontrou, quantas descartou e por quê) e o registro da função que gera as pautas. Confirmar a causa antes de corrigir.
2. **Corrigir a causa encontrada** e buscar de novo as pautas de 04/12 até hoje, sem duplicar as que já existem e sem mexer nas linhas vindas das planilhas das equipes.
3. **Encerrar as execuções presas de 03/12 e 04/12** como interrompidas, para não confundir a contagem.
4. **Reduzir o e-mail repetido:** enviar só quando a situação de um tribunal muda (atrasou, ficou indisponível ou normalizou) e, para atraso contínuo, no máximo um lembrete por semana.
5. **Melhorar o texto do aviso:** deixar claro que o atraso é do site do DEJT (fora do nosso controle) e mostrar, para cada tribunal, a data da última pauta que o sistema conseguiu capturar.
6. Conferir com a próxima execução real que as pautas voltaram a entrar e que o aviso só sai quando houver mudança.

## Detalhes técnicos

- Aviso: `supabase/functions/alertar-dejt-fonte-atrasada` (estado em `alertas_dejt_fonte_estado`; condição `problema && !avisadoHoje` gera o reenvio diário). Mudar para reenvio só em mudança de `estado` ou após 7 dias de `notificado_em`.
- Datas da edição usam `last-modified` convertido em UTC; passar a converter em BRT para não mudar o dia em arquivos publicados à noite.
- Pautas: `execucoes_agendadas` tipos `djet_pautas`/`djet_pautas_servidor`; `pautas_tst` com `origem = 'djen_auto'` parou em 04/12; investigar `gerar_pautas_tst_auto` e o cron pós-execução.
