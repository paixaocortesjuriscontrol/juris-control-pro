# Reclamação da Dra. Isabela Ribeiro — prazos da estagiária Esther

## O que os dados mostram (consultado agora)
- Esther Campos é **estagiária** nas coordenações Dra. Isabela Ribeiro e Dr. Carlos Elias, mas o **perfil geral** dela no sistema é **Advogado**. É por isso que o topo da tela mostra "Advogado": a mudança feita na coordenação altera só o cargo dentro da coordenação, não o perfil geral. Esse ponto **procede**.
- A Esther tem só **4 prazos** no sistema (3 abertos: RO 02/12, DEFESA 07/12, PGT EXECUÇÃO 14/12; 1 baixado). Em **todos** a Dra. Isabela também está como responsável, junto com Gisele e Dr. Carlos.
- A coordenação da Dra. Isabela tem a visão completa do escritório ligada, e ela é coordenadora dela.
- Conclusão: esses 3 prazos deveriam aparecer para ela tanto no modo Pessoal quanto no Escritório. Se ela espera ver mais, esses outros prazos **não estão atribuídos à Esther** no sistema (podem estar só com outra pessoa ou ainda não cadastrados).

## Proposta
1. Pedir à Dra. Isabela o print da tela inteira (mês exibido, filtros de situação/data/pessoas) e um exemplo de prazo que ela esperava ver. Com isso confirmo se é filtro (ex.: mês ou "Data da publicação") ou prazo não atribuído à Esther.
2. Mudar o perfil geral da Esther de Advogado para **Estagiário** (alteração de dados, só essa pessoa), para o topo deixar de mostrar "Advogado".
3. Na tela de Coordenações, ao trocar o cargo de um membro, mostrar um aviso curto de que o cargo vale só naquela coordenação e que o perfil geral é alterado em Administração — evita a mesma confusão.

## Detalhes técnicos
- Perfil geral: `user_roles.role` = `advogado` para `1de41af0-…`; passo 2 troca para `estagiario` (com backup da linha). Verificar antes se o perfil estagiário restringe algum menu que ela usa hoje.
- Cargo por coordenação: `membros_coordenacao.cargo = estagiario` (já correto).
- Header usa o papel global; não mudar essa lógica.
