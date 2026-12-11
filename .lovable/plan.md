# Reativar as 177 atividades da planilha da Dra. Isabela

## O que será feito
A planilha tem 177 atividades (147 tarefas e 30 prazos) da Santander Cível, todas entre as 237 apagadas por engano em 27/11. Elas não existem hoje no sistema, por isso "colocar como pendente" significa devolvê-las a partir da cópia de segurança daquela limpeza.

Para cada linha, identificada pelo código Projuris (TAR), a atividade volta exatamente como estava na cópia de segurança, com:
- mesmo processo, título, tipo, descrição, observações, etiquetas, modelo e código Projuris;
- os mesmos responsáveis e envolvidos;
- situação **Pendente**;
- datas **Prevista, Limite e Fatal** da planilha (colunas E, F e G), já corrigidas por ela.

Nada mais é alterado: as cópias antigas canceladas de 25/11 e as atividades parecidas que existem hoje ficam como estão; nenhuma outra coordenação é tocada.

## Conferências antes de gravar
1. Cópia de segurança datada das tabelas de atividades antes da devolução.
2. Se uma atividade com o mesmo código TAR já estiver ativa no processo, ela não é duplicada e entra numa lista para a Dra. Isabela.
3. Se algum código não for encontrado na cópia de segurança, a linha não é criada e entra na mesma lista.

## Depois
- Conferir no banco: 177 pendentes, com as datas da planilha e os mesmos responsáveis.
- Mandar à Dra. Isabela a lista das que ficaram de fora, se houver.
- As atividades aparecem na agenda dos responsáveis na hora, sem precisar publicar.

## Detalhes técnicos
- Fonte: `backup_copias_antigas_duplicadas_20261127` (+ `_resp`, `_env`, `_com`, `_mig`), casando por `projuris_cd`/TAR e coordenação.
- Datas lidas da planilha (datetime ou texto DD/MM/AAAA) → `data_inicio`/`data_vencimento`/`data_fatal`; `status = 'pendente'`.
- Inserção com o mesmo `id` original quando livre, para manter vínculos; participantes via tabelas de responsáveis/envolvidos.
- Backup prévio `backup_reativacao_isabela_20261211`.
