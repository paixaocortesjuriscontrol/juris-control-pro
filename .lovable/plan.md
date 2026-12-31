# Plano de segurança do Juris Control

Levantamento feito em 31/12/2026 (horário de Brasília), lendo o banco, as regras de acesso e o código. Nada foi alterado.

## O que encontrei, do mais grave ao menos grave

1. **Qualquer pessoa pode criar conta e já entra como advogado.** A tela de entrada tem "Criar conta" aberta; a conta nova nasce ativa e com o perfil advogado. É o ponto que agrava todos os outros: o verificador aponta 62 regras críticas e 60 de atenção do tipo "quem se cadastrar consegue ler, alterar ou apagar" (processos, documentos, pautas TST, workflows, dados Benner, entre outras).
2. **Os documentos dos processos estão em uma pasta pública.** A pasta `documentos_processos` tem 48.291 arquivos e está marcada como pública: quem tiver o endereço de um arquivo abre sem login. O sistema já usa links temporários, então a pasta não precisa ser pública. As pastas `equipe` e `projuris_planilhas` também estão públicas.
3. **Regras de arquivos frouxas.** 11 apontamentos: qualquer conta baixa arquivos de `processos-autos`, `dje-pdfs`, `dj-estaduais-pdfs` e `avatars`, e apaga arquivos de `processos-autos`.
4. **Rotinas que aceitam chamada sem identificação.** 79 rotinas do servidor estão configuradas para não exigir login. Numa primeira varredura, 21 delas não mostram nenhuma conferência de quem chama (por exemplo `fix-data-planilha`, `backfill-djen`, `classificar-publicacoes-tst`, `stf-proxy`, `comparar-dj-santander`). Essa lista precisa ser confirmada uma a uma antes de mexer.
5. **Duas tabelas de backup sem proteção ligada** (`backup_audiencia_ano_22027_20261203` e `backup_djen_leituras_isabela_20261202_disp26`) e 29 tabelas de backup/temporárias paradas no banco.
6. **Funções do banco abertas a quem não está logado:** 11, sendo `get_convite_by_token` a única que precisa disso (convite de cliente).
7. **Duas funções do banco que montam comandos em tempo de execução** (`deve_rodar_monitoramento` e mais uma), abertas a qualquer conta.
8. **Ninguém usa verificação em duas etapas:** 0 de 160 contas, incluindo os 4 administradores. Senha mínima de 6 caracteres na tela.
9. **7 contas sem perfil definido** em `user_roles`.

Itens da sua lista que já estão em ordem: todos os e-mails das 160 contas estão confirmados; não há regra liberando leitura a quem não está logado; não achei chave de serviço no código da tela.

## O que só você consegue fazer (painel do Supabase)

Não tenho acesso à conta nem às configurações de login do Supabase, então estes itens são seus. Não consigo confirmar daqui como cada um está hoje.

- Ligar a verificação em duas etapas na sua conta do Supabase e exigir de todos os membros da organização.
- Remover da organização quem não precisa mais de acesso; reduzir donos/administradores.
- Trocar chaves antigas: chave de serviço, tokens pessoais e qualquer senha ou chave que já tenha sido colada em conversa, ticket ou repositório.
- Em Authentication: ligar proteção contra senhas vazadas, aumentar o tamanho mínimo de senha, manter a confirmação de e-mail, revisar os limites de tentativas (login, cadastro, e-mail).
- CAPTCHA: não ligar agora; sem a parte correspondente na tela, o login para de funcionar.
- Restrição de rede no banco: só depois de eu listar os endereços que precisam continuar entrando (VPS da Hostinger e Google).
- Depois da etapa 1: desligar "Allow new users to sign up".

## O que eu faço no sistema, em ordem

Cada etapa com backup das regras antigas, teste e conferência depois; nenhuma apaga dado.

**Etapa 1 — Fechar o cadastro aberto**
- Tirar "Criar conta" da tela de entrada.
- A criação de usuários pela Administração passa a ser feita pelo servidor, só por administrador (hoje ela usa o mesmo cadastro aberto, então desligar o cadastro no Supabase quebraria essa tela).
- Conta criada fora desse caminho nasce inativa e sem perfil, em vez de advogado ativo.
- Listar para você as 7 contas sem perfil e as 5 criadas nos últimos 30 dias para conferência.

**Etapa 2 — Arquivos**
- Conferir que nenhuma tela depende de endereço público e tornar `documentos_processos`, `equipe` e `projuris_planilhas` privadas.
- Reescrever as regras das pastas para seguir a coordenação/processo do arquivo, e exclusão só por quem pode.

**Etapa 3 — Rotinas do servidor**
- Revisar as 79 rotinas sem exigência de login. As chamadas por pessoas passam a exigir login e perfil; as chamadas por agendamento passam a exigir uma chave interna. As que não são mais usadas (`fix-data-planilha` e correções pontuais) são retiradas.

**Etapa 4 — Regras das tabelas**
- Tratar os 62 apontamentos críticos por blocos (processos e documentos; agenda; Benner/TST; monitoramento), trocando "qualquer conta" por "membro da coordenação" ou "administrador", usando as funções que já existem.
- Tabelas escritas só por rotinas automáticas (logs, execuções, filas) deixam de aceitar gravação de usuários.
- Depois de cada bloco, conferir as telas com perfis diferentes (admin, coordenador, advogado, assistente geral, controladoria, cliente).

**Etapa 5 — Funções e backups**
- Fechar para quem não está logado as 10 funções que não precisam; corrigir as duas que montam comandos.
- Ligar a proteção nas duas tabelas de backup e te entregar a lista das 31 tabelas de backup/temporárias para você decidir quais podem ser exportadas e removidas.

**Fora desta rodada, por decisão sua:** proteção das contas (verificação em duas etapas, CAPTCHA, senha maior na tela, passkeys). Por isso o CAPTCHA também não deve ser ligado no painel do Supabase por enquanto.

## Como garantir que nada pare

Regra para todas as etapas: nenhuma tela, busca automática, aviso ou acesso de cliente pode deixar de funcionar.

- **Medir antes de fechar.** Antes de restringir qualquer regra, levanto pelo uso real quem depende dela: telas que leem ou gravam, rotinas agendadas, a VPS da Hostinger/Google e o portal do cliente. Só fecho o que comprovadamente ninguém legítimo usa.
- **Rotinas do servidor em duas fases.** Primeiro passam a aceitar a chave interna e apenas registram as chamadas que chegariam sem identificação, sem recusar nada. Depois de alguns dias úteis sem chamada legítima no registro, a recusa é ligada, rotina por rotina.
- **Um bloco por vez, com volta imediata.** Cada mudança de regra guarda a regra anterior e tem o comando de volta pronto; se algo falhar, desfaço na hora.
- **Conferência depois de cada bloco:** execução seguinte do DJEN Servidor, Kurier, DEJT/Pautas, avisos por e-mail, portal do cliente e as telas principais com perfis diferentes.
- **Fora do horário de uso:** mudanças no banco à noite ou no fim de semana, nunca perto das buscas de 07:00 e 10:00.
- **Sem desligar o cadastro no Supabase antes da hora:** só depois de a criação de usuários pela Administração e o convite de cliente estarem testados no caminho novo.
- **Arquivos:** a pasta de documentos só vira privada depois de eu confirmar que nenhum registro guarda endereço público antigo; se houver, converto os registros antes.

## Detalhes técnicos

- Etapa 1: nova edge function `admin-criar-usuario` (verifica `has_role(admin)`, usa `auth.admin.createUser`); `handle_new_user` deixa de inserir `advogado` e grava `profiles.ativo = false` quando não vier do caminho administrativo; `Administracao.tsx` e `Auth.tsx` ajustados. O fluxo de convite de cliente (`aceitar-convite-cliente`) é mantido e revisado.
- Etapa 2: `supabase--storage_update_bucket` para `public=false`; políticas em `storage.objects` por migration, amarradas ao caminho/`documentos`.
- Etapa 3: validação do login no código (`getClaims`) onde há chamada por usuário, primeiro em modo somente registro; para cron, cabeçalho com segredo gerado (`generate_secret`) conferido no handler e atualizado nos jobs `pg_cron`.
- Etapa 4: migrations por bloco, com `pg_policies` anteriores salvas em tabela de backup datada; reaproveitar `is_member_of_coordenacao`, `can_access_processo`, `has_role`. Sem mudar as regras já registradas (assistente geral lê tudo; participantes veem tarefas/audiências).
- Etapa 5: `REVOKE EXECUTE ... FROM anon, public`; `ENABLE ROW LEVEL SECURITY` nos dois backups; `deve_rodar_monitoramento` sem SQL dinâmico e restrita ao `service_role`.
- Fora do escopo desta rodada: avisos de desempenho do verificador (529 regras lentas, 139 duplicadas, 27 índices repetidos, 80 chaves sem índice).

## Ordem sugerida e risco

Etapas 1 e 2 primeiro (maior ganho, baixo risco de afetar a equipe). Etapa 4 é a mais delicada: feita em blocos, com publicação e conferência entre eles. Cada etapa é uma entrega separada; a equipe só vê o efeito na tela depois de publicar.
