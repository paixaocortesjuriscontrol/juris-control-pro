# Vincular as atividades da Dra. Isabela Ribeiro aos procedimentos administrativos

## Objetivo

Cadastrar os três procedimentos administrativos que hoje só existem no título das atividades e ligar as quatro atividades a eles, sem mudar título, data, situação, responsáveis ou observações de nenhuma atividade.

## O que foi conferido agora

- As quatro atividades estão na Coordenação Dra. Isabela Ribeiro, sem processo vinculado.
- Nenhum processo cadastrado tem esses três números.
- Duas atividades trazem na descrição o cliente PROTEGE; a do IC 001343 não informa cliente.
- O cliente "Protege S.A. Proteção e Transporte de Valores" já tem 59 processos nessa coordenação. Existe um segundo cadastro parecido ("PROTEGE S/A – Proteção e Transporte de Valores"), sem processos nela, que não será usado.

## Processos a cadastrar

| Número | Tipo | Cliente | Atividades ligadas |
|---|---|---|---|
| 001617.2025.23.000/7 | Administrativo | Protege S.A. Proteção e Transporte de Valores | 2 (vencimentos 16/04/2026 e 23/07/2026, cumpridas) |
| 001366.2026.23.000/3 | Administrativo | Protege S.A. Proteção e Transporte de Valores | 1 (vencimento 02/10/2026, cumprida) |
| 001343.2026.23.000/4 | Administrativo | em branco | 1 (vencimento 09/12/2026, protocolada) |

Em todos: Coordenação Dra. Isabela Ribeiro, área trabalhista, situação ativo, parte contrária "Ministério Público do Trabalho" e demais campos em branco para a equipe completar na ficha.

## Passos

1. Guardar uma cópia de segurança das quatro atividades (identificação e vínculo atual, que é vazio) em uma tabela datada de 17/12/2026.
2. Cadastrar os três processos acima, conferindo antes que nenhum deles passou a existir.
3. Ligar cada atividade ao seu processo, alterando somente o vínculo.
4. Conferir: três processos novos, quatro atividades vinculadas, títulos, datas e situações idênticos aos da cópia, e nenhum aviso por e-mail gerado pela operação.
5. Informar o resultado e como desfazer (retirar os quatro vínculos e excluir os três processos).

## Fora do plano

- A atividade "Fwd: caso estratégico : ACP Palmas (jornada) : MPT TO x Protege : 16495" não entra, porque o título não confirma que 16495 é número de processo.
- A atividade da Verônica Fonseca com o número 0010538-52.2023.5.03.0090 no título não entra, porque não foi cadastrada pela Dra. Isabela.
- Nada muda nas telas; não é preciso publicar.

## Detalhes técnicos

- Inserção em `processos` com `numero`, `tipo_processo = 'administrativo'`, `area = 'trabalhista'`, `status = 'ativo'`, `coordenacao_id = c548515f-4bf1-4c9f-b8fa-1f85d1765258`, `cliente_id = caa7d671-0f56-4139-b137-7f259df3ad08` (dois primeiros), `polo_ativo = 'Ministério Público do Trabalho'`. O gatilho `trg_normalizar_numero_processo` só reformata números de 20 dígitos; estes têm 16 e ficam como digitados.
- Atualização de `tarefas.processo_id` nos ids `06b5ce08-…`, `8cc40f18-…`, `507bdbc6-…` e `a14ce570-…`, por operação de dados sem sessão: os gatilhos `bloquear_configuracao_agendamento` e `guarda_corte_projuris` liberam chamadas sem usuário, e a fila de avisos ignora manutenção sem sessão.
- Cópia em `backup_vinculo_isabela_adm_20261217` (id, processo_id anterior), criada por migração com RLS ligado e acesso só de `service_role`.
- O gatilho de auditoria registrará a mudança de vínculo em cada atividade e a criação dos processos.

## Pontos a confirmar na aprovação

- Cliente em branco no IC 001343.2026.23.000/4.
- "Ministério Público do Trabalho" como parte contrária nos três.
