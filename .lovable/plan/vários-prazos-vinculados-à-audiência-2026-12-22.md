# Vários prazos vinculados à audiência

## Objetivo
Permitir que o advogado, ao cadastrar uma audiência, escolha se deseja vinculá-la a um ou mais prazos, criando-os na hora ou selecionando os já existentes. A vinculação será opcional e toda a interação nova ficará em painel lateral direito sobreposto.

## O que foi conferido
- O formulário compartilhado de audiências é `AudienciaFormSimplificado`, utilizado também pelo painel de novos itens e pelo cadastro na ficha do processo.
- Existe um caminho de criação de tarefa a partir de audiência que grava apenas um vínculo em `audiencias_detectadas.tarefa_id`. Esse campo tem referência para `tarefas`, mas não atende vários prazos.
- O cadastro completo de prazos é `PrazoDialog` e já oferece retorno do ID criado por `onAfterCreate`.
- As duas tabelas têm proteção de acesso ativa e regras próprias de leitura e alteração. O vínculo novo não ampliará essas permissões.

## 1. Escolha no cadastro da audiência
Adicionar a seção **Prazos vinculados**, inicialmente sem prazo:
- **Selecionar prazo existente**: abrir busca e permitir selecionar vários.
- **Criar novo prazo**: abrir o formulário completo de prazo à direita, mantendo os dados preenchidos da audiência.
- Mostrar título, situação, data limite e responsáveis/envolvidos de cada prazo selecionado.
- Permitir retirar uma seleção antes de salvar, sem excluir o prazo.
- Manter a possibilidade de salvar a audiência sem prazo.

A busca carregará apenas quando aberta, com pesquisa e paginação. Começará pelos prazos do mesmo processo e será limitada à coordenação escolhida e aos registros que o usuário pode acessar. Um prazo sem processo poderá ser escolhido explicitamente dentro da mesma coordenação, sem alterar automaticamente seu cadastro. Prazos de outro processo ou coordenação não serão oferecidos.

## 2. Criar o prazo na hora
Reutilizar o cadastro completo, com processo e coordenação da audiência como contexto, sem simplificar os campos usuais de título, descrição, modelo, datas e pessoas.
- Não calcular uma data de prazo automaticamente a partir da data da audiência.
- Exigir responsável ou envolvido conforme a regra já definida para as atividades.
- Não exigir publicação.
- Após salvar o prazo, incluí-lo entre os selecionados e permitir criar outro.
- Informar claramente que o prazo é salvo ao confirmar seu próprio formulário. Se o advogado cancelar depois o cadastro da audiência, o prazo permanece cadastrado, sem vínculo; não apagar atividades automaticamente.

## 3. Gravar e administrar os vínculos
Criar uma relação que comporte vários prazos por audiência, sem duplicar as atividades.
- Ao salvar a audiência, gravar os vínculos selecionados e confirmar o resultado antes de informar sucesso completo.
- Se a audiência for salva mas algum vínculo falhar, manter seu ID e o formulário de vínculos para tentar novamente, sem cadastrar outra audiência ou recriar prazos.
- Na ficha de uma audiência já cadastrada, oferecer a mesma seção para consultar, acrescentar e remover vínculos.
- Remover vínculo nunca exclui o prazo.
- Abrir a ficha completa do prazo vinculado em painel lateral direito; na ficha do prazo, exibir a audiência vinculada com acesso ao seu detalhe.
- Vincular, desvincular, concluir ou reagendar um registro não altera automaticamente datas nem situação do outro.

## 4. Compatibilidade e segurança
- Preservar `audiencias_detectadas.tarefa_id` e os vínculos antigos, inclusive os que apontam para tarefas que não são prazos.
- Aproveitar os vínculos antigos de prazos na nova relação, sem criar tarefas ou modificar suas datas, situações ou responsáveis.
- Adequar o caminho antigo de criação a partir da audiência para não sobrescrever os novos vínculos múltiplos.
- Ler vínculos somente quando o usuário puder consultar os dois registros; criar/remover somente quando puder administrar a audiência e consultar o prazo, respeitando também as restrições de alteração já existentes.
- Validar no armazenamento a compatibilidade de coordenação, processo e classificação de prazo, não apenas na tela.
- Registrar vinculação e desvinculação na auditoria da audiência; não produzir notificações de criação duplicadas para prazos existentes.

## Detalhes técnicos
- Criar por migração `public.audiencias_prazos`, com referências à audiência e à tarefa que representa o prazo, unicidade do par, autoria e datas de registro/atualização, índices para consulta nos dois sentidos, concessões explícitas e políticas de acesso.
- Antes da implementação das políticas, conferir os validadores de edição e os gatilhos das duas atividades para reutilizar as regras efetivas, sem inferir permissão apenas pelo cargo ou pela leitura.
- Usar operações autenticadas e validação no servidor para inclusão/remoção. Não introduzir chave privilegiada no navegador nem alterar políticas gerais de tarefas e audiências.
- Carregar vínculos sob demanda e reaproveitar consultas compartilhadas; evitar uma consulta extra por linha da agenda.
- Atualizar os pontos que compartilham `AudienciaFormSimplificado`, o fluxo antigo de tarefa da audiência e os detalhes completos dos dois tipos de atividade.
- Aguardar a atualização das consultas de audiência, prazo, vínculos e agenda antes de fechar o painel ou informar sucesso.
- Cabeçalho e ações fixos, conteúdo central rolável em todos os novos painéis.

## Conferência e entrega
Testar:
1. Salvar audiência sem prazo.
2. Vincular dois prazos existentes e reencontrá-los após reabrir.
3. Criar dois prazos na hora e vinculá-los sem duplicação.
4. Cancelar a seleção ou remover um vínculo sem excluir o prazo.
5. Recusar vínculo duplicado, de outra coordenação ou de outro processo.
6. Respeitar acesso restrito e alteração permitida, inclusive para assistente.
7. Preservar vínculos antigos e não alterar datas/situações do outro registro.
8. Recuperar falha de vínculo sem duplicar a audiência já salva.

Conferir os painéis na aplicação, executar os testes das regras e corrigir os erros de compilação. Atualizar a versão do menu e o manual. Se o acesso às telas autenticadas impedir a conferência visual, registrar essa limitação na entrega.
