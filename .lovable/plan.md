# Coordenação "Teste DJEN Servidor" com os termos do Kurier

## O que o relatório do Kurier mostra

O arquivo é o cadastro oficial do Kurier (emitido em 05/06/2026): cada termo, em qual login está e em quais diários é pesquisado, mais as variações de nome.

- 40 nomes de pesquisa em 11 logins (39 termos de fato; "F & F Distribuidora" aparece com duas grafias).
- 2.300 linhas de termo x diário: 64 diários do DJEN e 99 diários antigos (DJSP, DJGO, DEJT dos TRTs, TREs, STF etc.).
- 118 variações de nome para 20 termos (ex.: "KRAFT HEINZ", "CONS HONDA", números de OAB dos advogados).

Conferência com o que o Kurier realmente entregou desde 01/10/2026:

- Faz sentido e continua atual: nenhuma publicação veio de termo ou tribunal fora do relatório.
- A coordenação de teste criada em 28/06/2026 ("Coordenação DJEN Termos Kurier", 39 termos, todos desligados, nenhuma busca feita) foi montada a partir desse mesmo cadastro, mas com duas falhas: Consórcio Nacional Honda sem tribunal e União Química com 11 dos 45 tribunais.

## O que será feito

1. Criar a coordenação **Teste DJEN Servidor**, com o Admin. Paixão Cortes como coordenador e único membro, sem detecção automática de audiências ou intimações e sem alertas por e-mail.
2. Cadastrar nela os **39 termos do relatório**, iguais ao Kurier:
   - mesmo tipo (parte ou advogado; advogados com a OAB);
   - mesmos tribunais do DJEN listados no relatório para cada termo;
   - as variações do relatório como nomes alternativos;
   - sem exclusões e sem condição concomitante, porque o Kurier não usa.
3. **Primeira etapa: ligar só os 14 termos em que o estudo de 30 dias achou diferença.** Os outros 25 ficam cadastrados e desligados, prontos para a etapa seguinte.

| Termo ligado na primeira etapa | Só o Kurier trouxe (30 dias) | Motivo no estudo |
|---|---|---|
| Consórcio Nacional Honda e Honda Automóveis do Brasil | 5.818 | Sem termo no DJEN Termos |
| Santander (TST) | 2.924 | Banco citado só no texto |
| GOL Linhas, GOL Transportes, Smiles, Webjet e VRG Linhas | 2.010 | TRT1, TRT2 e TRT15 fora dos termos |
| Seara Alimentos | 1.258 | Sem termo no DJEN Termos |
| Heinz | 952 | Kurier busca o nome curto |
| Osmar Mendes Paixão Côrtes, Carlos José Elias Júnior e Beatriz Martins Costa | 465 | Termos atuais têm condição ou exclusão |
| Renata Mouta Pereira Pinheiro | 331 | Tribunais não marcados |

4. Deixar a coordenação antiga de junho como está (desligada).
5. Depois de **5 dias úteis** de busca, gerar a planilha de conferência por equipe: para cada termo, o que o Kurier trouxe, o que o Servidor trouxe com o termo igual, quantas foram lidas e quantas viraram atividade. É com ela que cada equipe decide manter, ajustar ou cortar o termo, e você decide se liga os outros 25.

## O que fica de fora

- Os 99 diários antigos do relatório: o DJEN Termos não pesquisa neles (foram 959 publicações em 30 dias no estudo).
- TRE-ES, TRE-GO, TRE-SP e TJM-SP: não existem hoje na lista de tribunais do DJEN Termos. "TRF 1_AC" entra como TRF1.
- Nenhum termo, tribunal ou publicação das outras coordenações é alterado, e as publicações do Kurier não entram na coordenação de teste.

## Ponto de atenção: tempo da busca

Os 14 termos acrescentam cerca de 320 combinações de termo x tribunal às 3.694 de hoje (perto de 9% a mais; com os 39 seriam 18%). A busca das 10h de 17/12/2026 levou 75 minutos e já sofreu limite de acesso do DJEN. Vou acompanhar as duas primeiras buscas depois do cadastro; se o tempo passar de 2 horas ou as outras coordenações perderem publicações, desligo os termos de teste e aviso.

## Detalhes técnicos

- Um único comando de dados: insere em `coordenacoes` (área `civil`, `monitorar_distribuicoes`/`monitorar_redistribuicoes` falsos) e em `monitoramentos_djen` (`ativo = true` só nos 14 da primeira etapa, `somente_kurier = false`, `criado_por` = Admin. Paixão Cortes, `descricao` com os logins do Kurier).
- Base: linhas da coordenação `3654bea2…` (tipo, OAB, UF, `termos_or`, `buscar_parte`), com `tribunais` substituídos pela lista do relatório e `termos_or` completados com as variações.
- `config_deteccao_coordenacao` nasce pelo gatilho com tudo desligado; a coordenação não é ligada a nenhuma credencial do Kurier.
- Sem migração de estrutura e sem mudança de código; vale assim que cadastrado, sem publicar.
- Desfazer: desligar os 39 termos (ou apagar as publicações da própria coordenação de teste).
