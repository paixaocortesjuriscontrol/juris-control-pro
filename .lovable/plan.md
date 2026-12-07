# Corrigir pautas DEJT falsas na Coordenação JOMAGA

## O que está acontecendo (confirmado nos dados)
- O monitoramento "Avianca - nacional" da JOMAGA procura a parte **TACA**.
- A busca de pautas DEJT compara o texto sem acentos e sem exigir palavra inteira. Por isso "TACA" casa dentro de palavras comuns como "susTENTAÇÃO" (sustentacao), "alimenTAÇÃO", "aTACAdo" etc. — que aparecem em quase toda pauta ("sustentação oral").
- Resultado: praticamente todo processo de toda pauta entrou na JOMAGA. Por dia (BRT): 02/12 = 5.387, 03/12 = 5.620, 04/12 = 8.166 registros DEJT, contra cerca de 100 publicações normais/dia. Não são repetidas de fato: são processos diferentes, quase todos sem relação com a Avianca.

## O que será feito
1. **Exigir palavra inteira na busca de pautas DEJT**: termos, exclusões e condições concomitantes passam a casar só quando o termo aparece como palavra (ou expressão) completa — "TACA" casa "TACA S.A.", mas não "sustentação". Vale para todas as coordenações, nas próximas rodadas.
2. **Limpar as pautas falsas já gravadas, com backup**: copiar para uma tabela de backup todas as pautas DEJT da JOMAGA desse monitoramento e descartar (status descartada) só as que **não** contêm TACA como palavra inteira nem outro termo da coordenação. As verdadeiras ficam. Nada de outras coordenações é tocado.
3. **Conferir outras coordenações** com termos curtos que possam ter o mesmo efeito e apresentar a contagem antes de limpar qualquer coisa fora da JOMAGA.
4. Teste automático da regra de palavra inteira (TACA casa "TACA", não casa "sustentação").

## Detalhes técnicos
- `supabase/functions/buscar-dejt-pautas/index.ts`: `matchBlocoMonitoramento` e `condicaoConcomitanteAtendidaBloco` trocam `blocoNorm.includes(tn)` por um teste com limites de palavra sobre o texto normalizado (regex `(^|[^a-z0-9])termo([^a-z0-9]|$)`, termo escapado, cache por termo).
- Limpeza: `CREATE TABLE backup_dejt_jomaga_taca_<data>` via migração, depois `UPDATE publicacoes_djen SET status='descartada'` filtrando `fonte='dejt-pdf'`, `monitoramento_id='fca7c981-…'` e ausência de match por palavra inteira.
