# Robô RPA para o Benner (primeira fase)

Como não houve escolha, o primeiro preenchimento será o da Distribuição TST do Santander: turma, relator e data de distribuição de cada dossiê. São os mesmos dados que hoje vão no Layout de Carga.

## O que muda para a equipe
1. Na Distribuição TST, um botão "Enviar ao robô Benner" coloca os registros escolhidos numa fila. Ele só funciona em registros que tenham dossiê e processo conferidos.
2. Uma nova tela, "Execuções do robô Benner", mostra cada item como pendente, em andamento, lançado, erro ou precisa de conferência. Cada item traz a captura de tela e a mensagem do robô.
3. O login do Benner fica no Cofre de Senhas, por coordenação.
4. Na primeira fase, o robô preenche os campos e para antes de salvar (modo conferência). Um coordenador pode ligar o modo "salvar automaticamente" depois.
5. Antes de lançar, o robô confere se o dossiê no Benner corresponde ao processo e às partes. Se não corresponder, marca "precisa de conferência" e não preenche nada. Isso evita repetir o problema dos dossiês trocados.

## Pré-requisitos (fora do sistema)
- O Santander autorizar a automação, de preferência com um usuário técnico.
- Confirmar se o Benner pede captcha ou dois fatores. Se pedir, o robô fica limitado ao modo assistido.
- O endereço do Benner e um dossiê de teste.

## Detalhes técnicos
- Tabela nova `fila_robo_benner`: id, coordenacao_id, dados_benner_id, campos jsonb, status, tentativas, mensagem, screenshot_path, timestamps. RLS por coordenação, e o robô grava o status por uma RPC SECURITY DEFINER com token.
- Worker Playwright (Node) no VPS Hostinger que já roda o DJEN. Ele busca a fila por uma Edge Function (verify_jwt + token do proxy), descriptografa a credencial com AES-GCM local e processa um item por vez, com intervalo entre eles.
- Bucket privado para as capturas de tela.
- Um item com erro volta para a fila no máximo 2 vezes; depois disso fica parado até alguém agir.
- Os seletores do Benner ficam isolados em um único arquivo de mapeamento, para que uma mudança de tela tenha ajuste rápido.

## Ordem
1. Teste manual do script com um dossiê (assim que o acesso existir).
2. Fila, tela de execuções e o botão na Distribuição TST.
3. Liberar o modo salvar automaticamente e outros preenchimentos.
