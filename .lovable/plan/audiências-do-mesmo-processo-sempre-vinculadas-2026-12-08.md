# Audiências do mesmo processo sempre vinculadas

## O que foi confirmado
- Processo 0001185-73.2026.5.08.0209 existe em Processos e Casos (coordenação diferente da das audiências).
- As 3 audiências dele (UNA 09/11/2026 em duas cópias e INSTRUÇÃO 16/03/2027) estão gravadas só com o número, sem o vínculo com o processo.
- A ficha lateral só procura audiências quando a atividade tem o vínculo; sem ele, a aba Audiências fica vazia. A agenda encontra porque pesquisa pelo número.

## Alcance
O plano não vincula só audiências. Ele vale para tudo o que pertence a um processo:
- **Audiências**
- **Tarefas, prazos e atas**
- **Eventos**

Qualquer um desses itens que tenha o número do processo, mas ainda não esteja ligado a ele, passa a ficar ligado. Assim o item aparece na ficha do processo e nas abas da ficha lateral (Audiências, Atividades, Publicações e Processo vinculado), seja qual for a tela de onde a pessoa abriu.

## O que muda
0. **Versão do menu:** passa para a próxima versão (10.5.14), com as novidades desta rodada.
1. **Ficha lateral (Painel e Minhas Responsabilidades):** quando a atividade não tem vínculo, o sistema localiza o processo pelo número e usa esse resultado. Assim as abas Audiências, Atividades, Publicações e Processo vinculado passam a mostrar tudo o que é do processo. A busca também aceita o número com ou sem pontuação.
2. **Vincular os registros que já existem:** audiências, tarefas/prazos e eventos sem processo, mas com número de um processo cadastrado, recebem o vínculo. Antes, é feito um backup da situação atual. Nada é apagado, e a coordenação de cada item continua a mesma.
3. **Vincular automaticamente daqui para frente:** sempre que um item for criado ou alterado com número e sem processo, o banco preenche o vínculo sozinho, em qualquer tela ou importação.

## Proteções contra mistura
- O número do item precisa bater nos 20 dígitos com o de um processo. Número parcial ou parecido não é ligado.
- Quando dois processos têm o mesmo número, nada é ligado, e o caso vai para a conferência.
- Antes de gravar, é gerada uma prévia com a contagem por tipo e uma amostra para conferir. Só depois disso os vínculos são aplicados.
- Tudo fica em backup, então qualquer vínculo pode ser desfeito.

## Regras
- Só é vinculado quando o número bate com exatamente um processo. Quando há mais de um, o item fica como está e entra na lista de conferência.
- O vínculo automático depende do número do processo gravado no item. Um item sem número e sem processo não tem como ser ligado sozinho, porque nada nele indica a qual processo pertence. Esses itens não mudam e vão para uma planilha de conferência, para a equipe vincular manualmente.
- Um vínculo já preenchido nunca é trocado.
- Todos os membros do escritório têm acesso a todos os processos: o vínculo e a ficha lateral mostram o processo e todas as suas audiências, tarefas, prazos e eventos para qualquer membro, mesmo quando o processo está em outra coordenação.

## Detalhes técnicos
- `useAudienciasProcessoFicha` e `ItemCalendarioResponsabilidade`: resolve `processoId` via `find_processo_by_digits` (ou consulta por dígitos) quando `processo_id` é nulo, e habilita a consulta só pelo número.
- Trigger BEFORE INSERT/UPDATE em `audiencias_detectadas`, `tarefas` e `eventos_agenda` (só nas que têm coluna de número), preenchendo `processo_id` quando houver um único processo com os mesmos dígitos.
- Backfill em lotes, com tabela de backup `backup_vinculo_processo_numero_20261208` (tabela, id, processo_id antigo).
- Os caminhos que listam as audiências do caso (ficha, página do processo, linha expandida) ficam alinhados pelo vínculo, conforme o aviso já registrado.
- A busca do processo pelo número na ficha usa a busca global já existente (`buscar_processos_global`), sem filtrar pela coordenação do usuário.
- Teste da regra "um único processo correspondente" no padrão do projeto.
