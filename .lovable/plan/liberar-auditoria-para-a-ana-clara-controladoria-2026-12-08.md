# Liberar Auditoria para a Ana Clara (controladoria)

## O que foi confirmado
- Ana Clara Fernandes tem perfil geral "estagiário" e cargo "controladoria" na Coordenação Santander Cível.
- Hoje (08/12, 09:03 BRT) foi dada a ela a permissão individual do menu Auditoria (`/auditoria-itens`).
- Mesmo assim a tela a manda de volta para o início: a página só abre para administradores e coordenadores e ignora a permissão por membro e o cargo controladoria.
- Os dados da auditoria também só aparecem completos para admin e coordenadores da coordenação; os demais veem apenas o histórico das atividades que já enxergam.

## O que muda
1. A tela Auditoria passa a abrir para quem tem a permissão do menu liberada (por membro ou por cargo na coordenação), além de admin e coordenadores.
2. Quem tem cargo controladoria na coordenação passa a ver o histórico completo das atividades dessa coordenação (somente leitura), igual aos coordenadores — sem acesso a outras coordenações.
3. Nenhum outro perfil ganha acesso; quem tem a permissão marcada como bloqueada continua bloqueado.

## Detalhes técnicos
- `src/App.tsx`: trocar `AdminOrCoordRoute` de `/auditoria-itens` por uma guarda que aceite admin/coord OU `permissoes_menu_usuario`/`permissoes_menu_coordenacao` com `permitido = true` (mesma lógica usada pelo menu lateral).
- Migração: nova política SELECT em `auditoria_tarefas` `TO authenticated` para membros com `membros_coordenacao.cargo = 'controladoria'` na `coordenacao_id` do registro.
- Testar entrando como usuário com essa configuração e conferir que a tela abre e lista os registros da Santander Cível.
