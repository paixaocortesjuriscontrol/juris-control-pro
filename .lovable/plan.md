# Painel individual do advogado: autos do PJe, prazos na agenda e peça pronta

## Objetivo
Cada advogado tem sua tela "Meu Painel de Peças". Nela os autos dos processos dele são baixados do PJe automaticamente, os prazos encontrados entram na agenda pessoal dele e uma minuta da peça fica pronta para ele revisar e aprovar.

## Como funciona para o advogado
```text
Intimação nova (DJEN / Monitoramento / PJe)
        │
        ▼
Baixa dos autos no PJe (com a credencial do próprio advogado)
        │
        ▼
Leitura com IA: tipo de prazo, data fatal, o que pedem
        │
        ├──► Prazo criado na agenda pessoal (situação "A confirmar")
        │
        └──► Minuta da peça gerada (teses da coordenação)
                    │
                    ▼
        Fila "Para verificar" no painel do advogado
        (Aprovar · Editar · Rejeitar · Baixar Word)
```

## Etapas, na ordem de construção
1. **Credencial individual**: o advogado cadastra o próprio login do PJe ou certificado A1 em Credenciais PJe (a tela já existe). Sem credencial, o painel avisa e não baixa nada.
2. **Fila de baixa dos autos**: cada intimação nova de processo em que ele é responsável gera um pedido de baixa. Um robô agendado processa a fila (começando pelo MNI; Judit como alternativa paga, só com o botão manual, para respeitar a franquia de R$ 3.000/mês).
3. **Leitura dos autos**: a IA (OpenAI direta, gpt-4o-mini, como já é padrão do sistema) lê a última decisão e extrai tipo de prazo, dias e data fatal, calculada em dias úteis com os feriados da coordenação.
4. **Prazo na agenda**: cria o prazo com o advogado como responsável e situação "A confirmar". Nada é bloqueado se não houver publicação vinculada. Sem prazo automático a partir da Data Fatal do processo (regra já combinada).
5. **Peça pronta**: gera a minuta com as teses e modelos da coordenação, vinculada ao prazo, e grava em Peças Geradas com situação "Para verificar".
6. **Painel do advogado**: novo menu "Meu Painel de Peças" com cartões (Autos baixando · Prazos a confirmar · Peças para verificar · Aprovadas) e lista com o processo, prazo, autos (PDF) e a minuta. Ao aprovar, o prazo passa para "Minutado - Revisão" e a peça pode ser baixada em Word.
7. **Avisos**: notificação quando a peça ficar pronta, usando a fila de notificações que já existe.

## Decisões a confirmar
- Ligar automaticamente para todos os advogados ou cada coordenação escolhe quem participa (sugestão: coordenação liga/desliga, por causa do custo de IA).
- Quais tipos de prazo geram peça (sugestão inicial: contestação, réplica, recursos ordinário e de revista e embargos de declaração).

## Limitações honestas
- Tribunais sem MNI ou com captcha podem falhar na baixa; esses casos ficam marcados como "baixar manualmente".
- A minuta da IA é um rascunho: a verificação do advogado é obrigatória antes de protocolar.

## Detalhes técnicos
- Reusar: `credenciais_pje_usuario`, `baixar_autos_jobs`, `pecas_geradas`, funções `baixar-autos-pje`, `consultar-processo-mni`, `baixar-autos-judit`, `gerar-peca-juridica`, `src/lib/feriados.ts`, fila `notificacoes_fila`.
- Banco: em `baixar_autos_jobs` adicionar `usuario_id`, `publicacao_id`, `etapa` (baixando/lendo/prazo_criado/peca_gerada/erro); em `pecas_geradas` adicionar `tarefa_id` e `status_revisao` (para_verificar/aprovada/rejeitada); tabela `config_painel_pecas` por coordenação (ativo, tipos de prazo). RLS: cada advogado vê só os próprios; coordenadores veem os da coordenação.
- Nova função `processar-fila-autos` (cron a cada 30 min, horário comercial BRT, ≈20 execuções/dia) que encadeia baixa → leitura → prazo → peça, com idempotência por publicação.
- Nova página `src/pages/MeuPainelPecas.tsx`, item de menu e painel lateral direito para abrir autos e minuta.
