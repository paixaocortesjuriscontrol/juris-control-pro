# Corrigir a etiqueta "AÇÃO 1968" que passou a marcar todos os processos da GOL

## O que aconteceu (confirmado no banco)
- A etiqueta "AÇÃO 1968" (coordenação da Bruna) estava ligada ao cliente repetido "Gol Linhas Aereas S/A". Etiquetas ligadas a um cliente são aplicadas automaticamente a todos os processos e atividades desse cliente.
- Esse cadastro repetido tinha poucos casos, então a etiqueta ficava só neles (1.895 marcações).
- Na unificação de clientes de 09/12/2026, às 14h23 (BRT), o repetido foi juntado ao "GOL LINHAS AEREAS S.A." principal, e a etiqueta passou junto. Com isso, em poucos minutos ela foi aplicada a todo o cliente GOL: 21.359 marcações novas (8.603 processos, 6.842 tarefas, 5.485 prazos, 430 audiências e outras).
- A reclamação procede, e a causa foi a unificação, não algo que a Bruna fez.
- A outra etiqueta do cadastro repetido ("Gol Linhas Aereas S/A") não teve marcações novas.

## Correção
1. Guardar cópia de segurança das marcações da etiqueta antes de mexer.
2. Remover só as 21.359 marcações criadas automaticamente em 09/12/2026 entre 14h e 15h (BRT). As 1.895 de antes e as feitas à mão depois continuam.
3. Tirar o vínculo da etiqueta com o cliente GOL, para que ela não volte a se espalhar em processos novos da GOL. Ela continua existindo e a Bruna aplica nos casos específicos que quiser.
4. Conferir a contagem final da etiqueta e avisar o resultado.

## Detalhes técnicos
- Tabela `etiquetas_itens`, `etiqueta_id = 53dea100-eda7-4437-893a-8d9bb3516cc9`, `created_at` entre 2026-12-09 17:00 e 18:00 UTC; backup em `backup_etiqueta_acao1968_20261210`.
- `update etiquetas set cliente_id = null` nessa etiqueta; o trigger `trg_etiqueta_processo_replicar_del` cuida das cópias ao apagar.
- Nenhuma mudança de código.
