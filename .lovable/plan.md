# Nova comparação Kurier × Coordenação Teste e estudo de melhorias

## O que já foi conferido agora

- Os 14 termos ativos da Coordenação Teste continuam em busca **Geral** desde 23/12/2026, 15h55 (Brasília). Os outros 25 termos seguem desligados.
- Depois da comparação preliminar, a Teste capturou mais quatro dias já em Geral: **22/12 (35), 23/12 (21), 24/12 (25) e 28/12 (11 até agora)**. O Kurier recebeu 476, 90, 82, 79 e 69 publicações (todos os logins) entre 22 e 28/12 — volume baixo por causa do recesso.
- As buscas que falharam em 17, 18 e 21/12 **não foram repetidas com sucesso**: em cada um desses dias ainda há 72 buscas pendentes e de 16 a 24 abandonadas após três tentativas, todas por bloqueio temporário do DJEN (erro 403).
- O bloqueio se repete **todos os dias** desde 17/12 nos mesmos tribunais: TRT1, TRT2, TST e STJ aparecem como abandonados em todos os dias conferidos.
- A planilha enviada (v2) é a comparação antiga, de quando os termos ainda eram por parte/advogado (366 só no Kurier, 129 só na Teste). Ela serve de base de "antes".

## Parte 1 — Nova comparação

1. Repetir as buscas pendentes e abandonadas de 17, 18, 21, 22, 23 e 24/12 somente para a Coordenação Teste, fora do horário de pico, e registrar quantas ainda falham.
2. Comparar dois blocos separados, com o mesmo critério das planilhas anteriores (mesmo identificador do DJEN; depois mesmo processo e data):
   - **Bloco A – 17, 18 e 21/12:** resultado definitivo da mudança para Geral, lado a lado com o "antes" da planilha v2.
   - **Bloco B – 22, 23, 24 e 28/12:** primeiros dias em que a busca diária já rodou em Geral, sem reprocessamento.
3. Para cada publicação que continuar só no Kurier, classificar a causa: tribunal bloqueado no dia, diário antigo fora do DJEN, tribunal fora da lista do termo, variação de nome não cadastrada, termo só no texto, ou não localizada.
4. Para cada publicação só na Teste, separar: Kurier trouxe em outra data, Kurier não cobre, ou ruído (homônimo/termo amplo).
5. Entregar a planilha `comparacao_kurier_teste_geral_definitiva_28-12-2026.xlsx` com: Resumo executivo (antes × depois), Resumo por termo, Por tribunal, Só no Kurier com causa, Só na Teste com causa, Buscas que falharam, e Estudo de melhorias.

## Parte 2 — Estudo de melhorias

O estudo vai medir, com números da comparação, o ganho esperado de cada frente e ordenar por impacto:

1. **Bloqueios do DJEN (403) em TRT1, TRT2, TST e STJ** — é a perda mais repetida. Avaliar: horário das buscas nesses tribunais, intervalo entre páginas, distribuição entre as VPS, número de tentativas antes de abandonar e uma repescagem automática no dia seguinte só para o que ficou abandonado.
2. **Lista de tribunais por termo** — apontar publicações do Kurier em tribunais que o termo da Teste não consulta e sugerir a inclusão, termo a termo.
3. **Variações de nome** — listar grafias que o Kurier encontrou e que não estão nas variações cadastradas (abreviações, acentos, "S.A.", "LTDA").
4. **Ruído da busca Geral** — medir quanto a Teste passou a trazer a mais por termo (principalmente SANTANDER no TST e HONDA) e sugerir palavras de exclusão ou restrição, para a equipe não receber volume inútil.
5. **Diários antigos fora do DJEN** (DJAL, DJMG, DJRN etc.) — quantificar o que só o Kurier entrega e que nenhuma busca no DJEN vai alcançar; isso define o que o Kurier ainda precisa cobrir.
6. **Publicações indexadas com atraso** — conferir quantas diferenças somem quando a busca é repetida um dia depois, para calibrar a repescagem.
7. **Próximos termos a ligar** — com base na cobertura, indicar quais dos 25 termos desligados podem entrar na próxima etapa do teste.

Cada item sai com: evidência (quantidade e % das diferenças), ação sugerida, esforço e risco. Nenhuma mudança de configuração é feita dentro do estudo; as ações aprovadas viram um plano próprio.

## O que não será alterado

- Termos, tribunais e publicações das demais coordenações.
- Os termos da Teste (permanecem como estão; só as buscas que falharam são repetidas).
- Nenhuma tela do sistema e nenhuma permissão.

## Limites

- Os dias 22 a 28/12 têm pouco volume por causa do recesso; o Bloco B serve como tendência, não como número final.
- Se o DJEN continuar bloqueando TRT1, TRT2, TST e STJ na repetição, a planilha sai com essas buscas marcadas como "não conferidas", em vez de contá-las como falha da Teste.

## Detalhes técnicos

- Coordenação Teste: `c0bfa925-6322-4fe0-abfe-2be1daa3235c`; fontes `publicacoes_djen` (Teste) e `kurier_publicacoes_raw` (payload com `TermoPesquisa`, `DataDisponibilizacao` em DD/MM/AAAA, `Processo`, `Diario`).
- Falhas em `execucoes_servidor_falhas` (status `pendente`/`abandonado`, `dia_brt`); repetição por novas linhas em `execucoes_servidor` do tipo `djen_paralela_servidor` restritas à Teste, uma data por execução, como em 23/12.
- Backup de referência dos termos: `/mnt/documents/.lovable/backup-teste-geral-20261223/`.
- Correspondência: `id_djen` → dígitos do processo + data de disponibilização; classificação de causa por partes, advogados e texto, como nas versões v2 e preliminar.
