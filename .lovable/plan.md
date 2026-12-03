# Processos de outras coordenações: encontrar e se incluir como responsável

## O que foi conferido
- Os 3 processos da Karina Benites Santos estão na Coordenação Dra. Renata Oficial: 0000524-17.2024.5.10.0013, 0000784-31.2023.5.10.0013 e 0000792-08.2023.5.10.0013. Existe ainda um quarto, 0000738-70.2026.5.10.0002, na Santander Trabalhista.
- Marcela Tavares é coordenadora e só participa da Santander Trabalhista.
- O sistema já deixa qualquer usuário ativo ver e editar qualquer processo, e incluir responsáveis. Não há bloqueio de permissão.
- O problema está na tela:
  1. A tela Processos e Casos abre já filtrada na única coordenação dela. Por isso o processo da Dra. Renata "não aparece" e o cadastro avisa que ele já existe.
  2. Na ficha, a lista de responsáveis abre filtrada pela coordenação do processo (Dra. Renata). Ela não aparece ali, porque é de outra equipe.
  3. Mesmo depois de incluída, o processo continua fora do filtro da coordenação dela, porque a Santander Trabalhista não entra como coordenação responsável.

## O que muda
1. **Busca em todas as coordenações**: em Processos e Casos, quando alguém digita número, nome da parte ou dossiê, a busca passa a procurar em todas as coordenações, mesmo com uma coordenação selecionada. Cada linha mostra a coordenação do processo (isso já existe).
2. **Aviso no cadastro duplicado**: quando o número já existe, aparece o botão "Abrir processo existente", que leva direto à ficha.
3. **Botão "Incluir-me como responsável"** na ficha do processo. Ele:
   - inclui o usuário como responsável, com a coordenação dele;
   - inclui a coordenação dele como coordenação responsável adicional, para o processo passar a aparecer no filtro da equipe dele;
   - não tira ninguém e não muda a coordenação principal (Dra. Renata continua).
4. **Lista de responsáveis**: o usuário logado sempre aparece no topo da lista, seja qual for o filtro de coordenação.
5. A alteração fica registrada no histórico do processo, com aviso aos responsáveis atuais.

## Fora do escopo
- Nenhuma mudança de permissão no banco (já está liberado).
- Não incluo a Marcela nesses 3 processos sem pedido. Se quiser, faço isso junto, com registro.

## Detalhes técnicos
- `src/pages/Processos.tsx` / `useProcessosPaginados`: com `search` preenchido, enviar `_coordenacao_id = null`, mostrando a etiqueta "Resultado em todas as coordenações".
- Novo `IncluirMeResponsavelButton` em `ProcessoDetalhesCompletos.tsx` / `ProcessoVisaoGeralForm.tsx`: upsert em `processos_responsaveis` (processo_id, usuario_id, coordenacao_id do usuário, ativo=true) e insert em `processos_coordenacoes_responsaveis` com on conflict do nothing; em seguida, `await invalidateQueries` de processo, responsáveis e listas.
- `SelecionarResponsaveisProcesso.tsx`: fixar o usuário atual nas opções, mesmo fora do filtro.
- Teste: regra "busca ignora filtro de coordenação" no hook de parâmetros.
- Regra registrada no AGENTS.md.
