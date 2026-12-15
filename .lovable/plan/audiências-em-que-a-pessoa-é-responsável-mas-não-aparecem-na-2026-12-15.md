# Audiências em que a pessoa é responsável, mas não aparecem na agenda dela

## O que foi conferido

A reclamação da Mayara Gonçalves procede, mas a causa não é a que ela imaginou.

- Ela **foi incluída como responsável**. A audiência que ela recadastrou em 15/12/2026 (processo 1002149-72.2026.5.02.0029, 14/04/2027 às 15h30) já existia desde 14/12/2026 às 18h01, cadastrada por Cleiton Júnior na Coordenação Citibank, com os responsáveis Jéssica Alves, Mayara Gonçalves, Saulo Leal, Vitor Gomes e Beatriz Costa.
- A Mayara é assistente só da Coordenação Dra. Beatriz Costa; **não é membro da Coordenação Citibank**.
- A regra de leitura das audiências só libera: administrador/coordenador, quem cadastrou, e membros da coordenação da audiência. **Ser responsável ou envolvido não libera a leitura.** Nas tarefas e prazos essa liberação já existe; nas audiências, não.
- Resultado: 13 audiências em que a Mayara é responsável ficam invisíveis para ela (6 ainda por acontecer). No sistema todo são 41 audiências em aberto nessa situação, envolvendo 19 pessoas.
- Por isso ela vem recadastrando as mesmas audiências na Coordenação Dra. Beatriz Costa desde novembro (ex.: 1000909-05.2026.5.02.0011, 1001400-89.2026.5.02.0050, 1001255-55.2026.5.02.0075), que ficam em dobro.

Ponto à parte, que é de cadastro e não de sistema: três audiências recentes do Citibank lançadas por Cleiton Júnior têm só o Vitor Gomes como responsável (1002061-02.2026.5.02.0072, 1002110-87.2026.5.02.0025 e a segunda cópia de 1001822-16.2026.5.02.0066). Nessas, a Mayara realmente não foi incluída.

## O que será feito

1. Liberar a leitura da audiência para quem está nela como responsável ou envolvido, igual ao que já vale para tarefas e prazos. Só leitura; quem pode editar continua como está.
2. Conferir, com os dados da Mayara, que as 13 audiências passam a ser devolvidas para ela na agenda pessoal e que nenhuma outra audiência do Citibank fica visível.
3. Registrar a regra no `AGENTS.md`.

Nada é apagado nem alterado nas audiências existentes. As cópias que a Mayara cadastrou ficam como estão; a decisão de cancelar as repetidas é da equipe.

## Detalhes técnicos

- Nova função `public.sou_participante_audiencia(_audiencia uuid)` (STABLE, SECURITY DEFINER, `search_path = public`, só `auth.uid()`), lendo `audiencias_advogados.advogado_id` e `audiencia_envolvidos.usuario_id`; `REVOKE` de `public`/`anon`, `GRANT EXECUTE` a `authenticated`.
- Nova política de SELECT em `audiencias_detectadas` para `authenticated`: `sou_participante_audiencia(id)`. As políticas atuais não mudam.
- `get_agenda_pessoal` é INVOKER e lê audiências sob RLS, então a política basta; a verificação do passo 2 confirma isso simulando o usuário (`set local role authenticated` + `request.jwt.claims`) numa consulta de leitura.
- Sem mudança de tela, portanto sem necessidade de publicar.

## Ideia opcional

Texto para orientar a equipe do Citibank a incluir sempre a Mayara como responsável, ou cadastrá-la como responsável fixa de AUDIÊNCIA na Coordenação Citibank (hoje essa coordenação não tem responsáveis fixos).
