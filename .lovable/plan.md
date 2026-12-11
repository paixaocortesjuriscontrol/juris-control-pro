# Devolver as 237 atividades do Projuris que sumiram, conferindo antes

## O que aconteceu (conferido no banco em 11/12)
- 13/11: a planilha do Jhon (agenda futura, 16/11 em diante) criou as atividades corretas.
- 25/11: o backup do Projuris da Santander Cível trouxe outra cópia das mesmas atividades (mesmo código TAR), em versão desatualizada (ex.: DEFESA FICTA no lugar de DEFESA).
- 27/11: a limpeza de cópias duplicadas de carga manteve a de 25/11 e apagou a de 13/11, com cópia de segurança. Saíram 239; 2 voltaram no mesmo dia; **237 continuam fora** (60 prazos e 177 tarefas). Todas as 237 estão na cópia de segurança dessa limpeza.

## Conferência antes de devolver (cada uma das 237)
Para cada atividade da cópia de segurança, verificar no processo:
1. **A mesma atividade já existe** (mesmo código TAR ou mesmo ID) → não devolve.
2. **Existe atividade de mesmo título** criada ou alterada por alguém da equipe depois de 25/11 → não devolve; vai para a lista de conferência.
3. **Existe só a versão de 25/11 do backup** (título diferente, ex. DEFESA FICTA, ou cancelada pelo sistema) → devolve a correta e deixa a antiga como está, com observação apontando a restaurada.
4. **Não existe nada** → devolve.

## Como devolver
- Com os mesmos responsáveis, envolvidos, comentários e documentos da cópia; situação pendente; observação "Restaurada da agenda Projuris de 13/11".
- Cópia de segurança do estado atual antes de qualquer gravação.
- Nada de outras coordenações é tocado; nenhuma atividade existente é apagada ou sobrescrita.

## Entregas
- Planilha com as 237 e o resultado de cada uma (devolvida / já existia / alterada pela equipe / versão antiga).
- Lista separada dos vencidos até 11/12 sem substituta (levantados em 11/12: 17 prazos e 103 tarefas, entre elas 3 defesas), para a coordenação avaliar perdas. Os vencidos voltam marcados na observação como "vencido fora da agenda".

## Para não repetir
- Regra: nenhuma carga ou limpeza do Projuris apaga ou substitui atividade com data a partir de 16/11; em duplicadas, comparar o conteúdo e nunca apagar pela data de carga (registrar na memória do projeto).

## Detalhes técnicos
- Fonte: `backup_copias_antigas_duplicadas_20261127` (+ `_resp`, `_env`, `_com`, `_mig`).
- Inserção com o ID original quando livre; comparação por TAR, `processo_id` e título normalizado.
