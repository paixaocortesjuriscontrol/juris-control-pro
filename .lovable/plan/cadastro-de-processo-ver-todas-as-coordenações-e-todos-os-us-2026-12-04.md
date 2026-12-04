# Cadastro de processo: ver todas as coordenações e todos os usuários

## O que acontece hoje (confirmado)
- Na ficha de processo (novo e edição), o campo **Coordenação Responsável** só lista as coordenações de que a pessoa é membro (admin vê todas).
- O seletor de **Responsáveis** filtra os usuários pelas coordenações da pessoa; quem tem uma só coordenação fica travado nela.
- O banco também limita: usuários comuns só leem as coordenações e os membros das coordenações a que pertencem. Por isso, mudar só a tela não bastaria.
- Já **Outras Coordenações Responsáveis** tenta listar todas, mas pelo mesmo bloqueio também só mostra as da pessoa.

## O que vai mudar
1. **Coordenação Responsável**: mostra todas as coordenações do escritório, para qualquer perfil.
2. **Outras Coordenações Responsáveis**: também mostra todas.
3. **Responsáveis**: lista todos os usuários do escritório, com o filtro por coordenação aberto em "Todas" e com todas as coordenações disponíveis. A coordenação escolhida no processo continua vindo pré-selecionada no filtro, mas pode ser trocada.
4. Nada muda nas outras telas: Painel, Monitoramento, DJEN e gestão de coordenações continuam isolados por coordenação.

## Detalhes técnicos
- Criar duas funções de leitura SECURITY DEFINER, só para usuários logados, retornando o mínimo:
  - `listar_coordenacoes_basico()` → `id, nome, area`.
  - `listar_membros_basico()` → `coordenacao_id, coordenacao_nome, usuario_id, nome` (nome via profiles_basic; sem e-mail ou outros dados).
  - `GRANT EXECUTE ... TO authenticated`; sem alterar RLS de `coordenacoes`/`membros_coordenacao` (evita vazar coordenações nas demais telas, regra de isolamento).
- `ProcessoVisaoGeralForm.tsx`: `coordenacoesTarefa` passa a usar `listar_coordenacoes_basico`.
- `CoordenacoesResponsaveisPicker.tsx`: lista via a mesma função.
- `SelecionarResponsaveisProcesso.tsx`: membros via `listar_membros_basico`; filtro sem trava de coordenação única e sem restringir a `idsPermitidos`.
- Gravação: o banco já permite incluir responsáveis e coordenações adicionais em processos (confirmado no pedido da Marcela); verificar na implementação que salvar com coordenação de outra equipe não é recusado e confirmar a linha retornada.
- Registrar a regra no AGENTS.md e na memória (cadastro de processo vê todas as coordenações/usuários).
