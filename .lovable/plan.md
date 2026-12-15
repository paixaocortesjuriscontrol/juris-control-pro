# Buscar os cadernos que faltam no DEJT por outro caminho

## Objetivo
Quando o repositório oficial do DEJT não traz o caderno de um tribunal (hoje TRT6, TRT16, TRT23, TRT24 e TRT14), a rotina de pautas tenta uma segunda fonte antes de dar o tribunal como defasado.

## Passos
1. **Mapear as fontes alternativas.** Para cada TRT que costuma faltar, testar de onde o servidor consegue baixar a pauta da sessão:
   - publicações de pauta no DJEN (Comunica PJe), que o sistema já consulta;
   - a página de pautas/sessões do próprio site do TRT;
   - o PDF do caderno DEJT num endereço com data.
   Anotar quais respondem para o servidor (alguns bloqueiam acesso automático, como o portal dejt.jt.jus.br).
2. **Usar o DJEN como primeira alternativa.** O DJEN já traz publicações de "pauta de julgamento" de vários tribunais. Quando o caderno do DEJT faltar, a rotina monta as pautas daquele tribunal a partir dessas publicações, com a mesma separação entre equipes e sem duplicar o que já existe (mesmo processo e mesma data de julgamento).
3. **Site do TRT só onde funcionar.** Para os tribunais que o DJEN não cobrir e cujo site responder, criar uma leitura específica da página de pautas. Os tribunais que bloquearem o acesso ficam de fora e o motivo aparece no aviso.
4. **Ajustar o aviso de fonte defasada.** O e-mail e o painel passam a dizer de onde veio a pauta de cada tribunal (DEJT, DJEN ou site do TRT). O aviso de defasado só sai quando nenhuma das fontes trouxe nada.
5. **Conferir.** Rodar a rotina numa data em que o TRT6 faltou no DEJT e comparar as pautas encontradas com as publicações do dia. Conferir que nenhuma pauta saiu duplicada nas três planilhas.

## Detalhes técnicos
- Fallback em `supabase/functions/buscar-dejt-pautas` depois de `fetchDejtIndice`, quando `dejtNomeArquivo(sigla)` não estiver em `indice.arquivos`.
- A fonte DJEN reaproveita as publicações já gravadas em `publicacoes_djen` com o mesmo critério de `gerar_pautas_tst_auto`. Sem chamadas novas a serviços pagos.
- Leitores de site por tribunal ficam em `_shared/` e são ligados por uma tabela de configuração em código, para incluir ou tirar tribunais sem mudar a rotina.
- `alertas_dejt_fonte_estado` ganha a fonte usada no estado gravado (metadados), sem mudar o que já está registrado.
- Testes: um teste para "caderno ausente → usa DJEN" e um para "nenhuma fonte → aviso de defasado".

## Fora do escopo
- Tribunais em que nenhuma fonte libera acesso automático continuam aparecendo como defasados.
