# Escolha do tipo de processo ao criar atividades

## Situação confirmada

- Em **Processos e Casos**, o cadastro novo oferece **Judicial**, **Administrativo** e **Outro**. A escolha muda o exemplo e a máscara do número: CNJ para Judicial, formato administrativo para Administrativo e texto livre para Outro.
- Nos formulários de atividade, **Tarefa/Ata** e **Evento** pesquisam processos por número ou partes, mas não têm essa escolha de tipo.
- **Prazo** e **Audiência** apresentam o campo com exemplo CNJ e aplicam formatação ao sair da digitação, sem oferecer a escolha existente em Processos e Casos.
- A página `/nova-tarefa` continua acessível e tem um formulário próprio; portanto, também precisa receber o ajuste para não ficar diferente do painel lateral.

## Comportamento da tela

1. Incluir **Tipo de Processo** junto ao campo de vinculação do processo em **Tarefa, Ata, Prazo, Evento e Audiência**, tanto no painel lateral quanto nas demais telas que reutilizam esses formulários. A página `/nova-tarefa` também será ajustada.
2. Usar as mesmas opções de Processos e Casos:
   - **Judicial**: opção inicial, mantém a máscara `0000000-00.0000.0.00.0000`.
   - **Administrativo**: aceita números como `14152.127256/2023-39`, sem transformar o conteúdo em CNJ.
   - **Outro**: aceita o número em qualquer formato, preservando letras, barras, pontos e hífens.
3. A busca passará a procurar o texto digitado no número gravado e, quando fizer sentido, também pelos dígitos normalizados. Os resultados continuarão mostrando o número original e as informações que ajudam a identificar o processo.
4. A escolha do tipo servirá apenas para orientar a digitação e localizar o cadastro. Ela **não criará outro processo, não trocará o tipo gravado no processo e não alterará atividades antigas**.
5. Ao abrir a atividade pela ficha de um processo, por uma publicação ou para editar um item já vinculado, o processo e seu número original serão preservados. O fluxo automático das publicações DJEN não mudará.
6. As regras atuais de coordenação, permissões, responsáveis/envolvidos, recorrência e salvamento permanecerão inalteradas.
7. Não haverá alteração de tabelas, colunas, políticas ou dados no Supabase.

## Detalhes técnicos

- Criar uma rotina compartilhada para as opções de tipo, exemplos e formatação do número, reutilizando as máscaras já existentes em vez de duplicar regras diferentes em cada tela.
- Ajustar `NovaTarefaDialog`, `PrazoDialog`, `EventoDialog`, `AudienciaFormSimplificado` e `pages/NovaTarefa.tsx`, mantendo o modo de apresentação já usado por cada formulário.
- Reutilizar a busca global de processos onde ela já estiver presente; ela aceita texto digitado e dígitos normalizados. Nos demais formulários, manter a consulta atual, incluindo o número sem máscara e respeitando o escopo de acesso existente.
- Ao selecionar um resultado, salvar somente o vínculo pelo identificador do processo, como já ocorre; em audiências sem vínculo, preservar o número digitado sem impor CNJ.
- Acrescentar testes pequenos para a formatação e a busca por tipo, sem testar textos ou aparência isoladamente.
- Atualizar os manuais de atividades e a versão para **10.5.59**.

## Verificação

- Testar Judicial com máscara CNJ, Administrativo com barra e Outro com letras e sinais, conferindo que a digitação e a saída do campo não destroem o número.
- No navegador, criar ou simular a criação de Tarefa, Prazo, Evento e Audiência com um processo administrativo e com um processo de formato livre, sem gravar dados de teste na base real.
- Conferir também `/nova-tarefa`, a abertura pela ficha do processo, a edição de item existente e a criação a partir de publicação DJEN.
- Confirmar que o processo escolhido permanece com seu tipo e número originais e que as regras de coordenação e de pessoas obrigatórias continuam funcionando.
- Revisar os erros de compilação e abrir as telas alteradas no computador e no celular antes de concluir.
- A equipe verá a alteração somente depois da publicação da versão **10.5.59**.
