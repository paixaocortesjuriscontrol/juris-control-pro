# Buscar as sessões de julgamento pela pesquisa do DEJT

## O que o teste mostrou
- O endereço que a Dra. Marcela mandou (`dejt.jt.jus.br/dejt/f/n/diariocon`) é uma tela de pesquisa: escolhe-se o caderno (Judiciário), a data inicial, a data final e o órgão (TST ou um TRT).
- O resultado dessa pesquisa é a **lista de diários do dia, em PDF**. As pautas das sessões estão dentro desses PDFs. O site não oferece as pautas em formato de lista ou de dados.
- Por isso **não dá para substituir os PDFs**: eles são a própria fonte. Dá, sim, para trocar o jeito de achá-los.
- Hoje o sistema baixa um arquivo fixo do DEJT, e o do TST está parado na edição de 02/12. Pela pesquisa, o sistema passa a achar todas as edições de cada dia, inclusive as extras.
- O site bloqueia acesso de fora do Brasil. A busca precisa sair pelo servidor que o escritório já usa para o DEJT.

## O que fazer
1. Trocar o arquivo fixo pela pesquisa por data e órgão, começando pelo TST.
2. Ler cada PDF encontrado com a mesma leitura de pautas que o sistema já tem.
3. Gravar as pautas na tela Pautas TST sem repetir as que já vieram pelo DJEN ou por planilha.
4. Buscar uma vez as edições de 03/12 a 07/12.

## Detalhes técnicos
- Ajustar `_shared/dejtTribunais.ts` / `buscar-dejt-pautas`: enviar o formulário `diariocon` (JSF, com sessão e campos ocultos) pelo proxy do VPS e extrair os links `downloadcaderno` do resultado.
- Reaproveitar o parser de PDF existente; gravar com `origem = 'dejt_auto'`; dedupe por processo + data da sessão.
