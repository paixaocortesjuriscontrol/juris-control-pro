# Defesas que vieram de "DEFESA FICTA" fora do filtro DEFESA

## Situação confirmada
- A reclamação procede. Alguns prazos que antes eram a tarefa "DEFESA FICTA" e foram mudados para o prazo "DEFESA" continuam ligados ao modelo antigo.
- Por isso o filtro "DEFESA" não os encontra, e eles também ficam fora da contagem e da divisão de prazos.
- Hoje são 11 prazos pendentes "DEFESA" nessa situação, mais 1 cumprido e 4 cancelados.
- A correção da tela (versão 10.5.39) já está pronta, mas ainda não foi publicada. A equipe continua vendo a versão antiga.

## O que fazer
1. Publicar a versão atual. Com isso, o Painel e Minhas Responsabilidades passam a mostrar esses prazos no filtro "DEFESA".
2. Corrigir também os registros: ligar os prazos "DEFESA" que ainda apontam para o modelo "DEFESA FICTA" ao modelo de prazo "DEFESA" da mesma coordenação. Assim, todas as telas e contagens ficam certas, inclusive as que leem o modelo direto, antes da cópia de segurança.
3. Conferir depois que o filtro "DEFESA" passa a mostrar os 11 pendentes e que o "DEFESA FICTA" deixa de mostrá-los.

## Detalhes técnicos
- Cópia de segurança: `backup_modelo_defesa_ficta_20261210` com (id, modelo_tarefa_id antigo).
- Atualizar `tarefas.modelo_tarefa_id` só onde `tipo_registro = 'prazo'`, o modelo atual é "DEFESA FICTA" do tipo tarefa e o título não contém "FICTA", apontando para o modelo ativo único de prazo "DEFESA" da mesma coordenação. Os itens sem modelo único ficam como estão.
- Não altera títulos, datas, responsáveis nem situação.
