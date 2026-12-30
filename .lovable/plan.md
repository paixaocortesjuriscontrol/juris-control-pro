# Cadastro da migração Maciel na Coordenação Dra. Isabela Ribeiro

## Objetivo
Cadastrar os 190 processos da planilha `Migração_DE_Maciel_PARA_Paixão_C..xlsx`, usando a Coordenação Dra. Isabela Ribeiro, com Isabela Ribeiro e Gisele Santos como responsáveis, sem criar campos novos no banco e sem editar diretamente o Supabase.

## Conferência já realizada
- A aba `Arquivo Ativos Projuris` tem 190 processos, todos com número CNJ completo, sem números repetidos e todos ativos.
- 180 ainda não existem no sistema.
- 2 já estão na Coordenação Dra. Isabela Ribeiro: `0000936-35.2025.5.10.0005` e `0001349-95.2023.5.10.0012`.
- 8 já estão em outras coordenações e serão apenas compartilhados com a Dra. Isabela, sem sair da coordenação atual:
  - Dra. Renata Oficial: `0003215-30.2012.5.02.0083`, `0011894-90.2016.5.03.0005`, `0010326-65.2015.5.01.0058`, `0010852-41.2014.5.15.0005`.
  - GOL: `0000880-86.2017.5.10.0003`, `0000113-91.2017.5.10.0021`.
  - Dr. Carlos Elias: `0000658-83.2020.5.10.0013`, `0100326-75.2022.5.01.0023`.

## Clientes
As grafias serão consolidadas por processo, usando o nome do cliente e a empresa da planilha:
- Protege: 120 processos, usando o cadastro já existente `Protege S.A. Proteção e Transporte de Valores`.
- PROAIR: 25 processos, com cliente novo.
- SEG: 15 processos, com cliente novo.
- PROSESP: 28 processos, com cliente novo — 27 da empresa PROSESP e 1 com o mesmo nome de cliente em outra empresa.
- Marcelo Baptista de Oliveira: 2 processos, com cliente novo do tipo pessoa física.

Os clientes novos serão vinculados à Coordenação Dra. Isabela Ribeiro. O segundo cadastro existente da Protege não será apagado nem unificado.

## Regras de gravação
- Novos processos: coordenação Dra. Isabela Ribeiro, área trabalhista, situação ativa, cliente conforme a consolidação acima.
- Responsáveis: Isabela Ribeiro como responsável principal e Isabela Ribeiro + Gisele Santos nos responsáveis do processo. Nenhum responsável já existente será removido.
- Processos já existentes na Dra. Isabela: preencher somente campos vazios e garantir os responsáveis; não sobrescrever dados já preenchidos.
- Processos de outras coordenações: somente acrescentar a Dra. Isabela como coordenação responsável adicional e garantir Isabela/Gisele como responsáveis. Não trocar cliente, partes, status, observações ou outros dados usados pela coordenação de origem.
- Não criar atividades, prazos, audiências, workflows nem consultas externas.

## Campos da planilha
Campos com equivalente na ficha serão preenchidos nos novos processos:
- Número atual do processo → número do processo.
- Pasta → pasta do cliente; Serial Import → identificador Projuris.
- Autor e Réu → polo ativo e polo passivo.
- Tipo de Ação → assunto; Natureza → natureza; Fase Atual → fase; Prognóstico → probabilidade.
- Tipo de Processo → tipo de processo; Natureza Financeira → natureza financeira.
- Advogado Principal da Pasta → responsáveis Projuris, preservando o nome original sem substituir Isabela/Gisele.
- Tribunal e justiça serão derivados do número CNJ quando possível.

Os demais campos serão preservados como texto nas observações do processo, com seus rótulos originais, incluindo: Estabelecimento, Empresa, Área de Negócio, Centro de Custo, Adverso Principal, Escritório Credenciado Principal, Data de Atribuição ao Escritório, Advogados do Cliente, Empresa Variante, Classificação de Faturamento, Data da baixa financeira, Data de cadastro, Data de Início, Processo Principal? e Transição. Datas sem equivalência exata não serão tratadas como distribuição, encerramento ou criação do sistema.

## Execução
1. Guardar nos Arquivos uma cópia de segurança dos 10 processos já existentes, com coordenações, responsáveis e clientes atuais, além da lista de clientes usados.
2. Adaptar a rotina de Envio em lote de processos para ler esse formato da Maciel, criar/vincular os clientes, gravar os dois responsáveis e montar as observações. A importação será feita pela rotina do sistema, sem edição manual direta no banco.
3. Fazer uma leitura de conferência antes de gravar, mostrando totais por cliente, novos, já existentes, compartilhados e linhas com erro. Nenhuma linha com número inválido ou cliente não resolvido será gravada.
4. Executar a importação em lotes, mantendo o preenchimento de campos vazios e o compartilhamento sem remover a coordenação original.
5. Conferir depois da gravação: 180 novos, 2 já na Dra. Isabela e 8 compartilhados; totais por cliente; responsáveis; ausência de duplicados pelo número normalizado; preservação dos dados das coordenações de origem.
6. Entregar uma planilha de conferência com o resultado linha a linha e os eventuais erros.

## Detalhes técnicos
- Coordenação: `c548515f-4bf1-4c9f-b8fa-1f85d1765258` (Coordenação Dra. Isabela Ribeiro).
- Responsáveis: Isabela Ribeiro `b38bf917-6370-48f4-a2fa-40408c43cb45`; Gisele Santos `6faf6142-eea5-44e0-8ddf-ef5d18263ccc`.
- Compartilhamento: `processos_coordenacoes_responsaveis`, com a coordenação original preservada e a Dra. Isabela como adicional (`principal = false`).
- Responsáveis: `processos_responsaveis`, sem duplicar vínculos já existentes.
- Observações: `processos.observacoes_processo`; não serão usados `dados_relatorio_cliente` nem novas colunas.
- Reutilizar o fluxo de `EnvioLoteProcessosSheet`, acrescentando o leitor específico da planilha Maciel e testes para consolidação de clientes, montagem das observações e tratamento dos já existentes.
