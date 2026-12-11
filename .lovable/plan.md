# Devolver as 237 atividades do Projuris que sumiram, conferindo antes

## O que aconteceu (conferido no banco em 10/12)
- As atividades da planilha do Jhon de 13/11 (agenda futura, 16/11 em diante) foram criadas no sistema.
- Em 25/11 uma limpeza das migrações antigas apagou 3.301 atividades com data depois de 13/11, com cópia de segurança antes.
- O novo backup do Projuris devolveu 3.064. **237 não voltaram** (60 prazos e 177 tarefas).
- Em parte dos processos o backup trouxe a versão antiga (ex.: DEFESA FICTA no lugar de DEFESA no 3002771-76.2026.8.06.0055), depois cancelada.

## Conferência antes de devolver (cada uma das 237)
Para cada atividade da cópia de segurança, verificar no processo:
1. **A mesma atividade já existe** (mesmo código TAR ou mesmo ID) → não devolve.
2. **Existe atividade de mesmo título** criada ou alterada por alguém da equipe depois de 25/11 → não devolve; vai para a lista de conferência.
3. **Existe só a versão antiga do backup** (título diferente, ex. DEFESA FICTA, ou cancelada pelo sistema) → devolve a correta e deixa a antiga como está, com observação apontando a restaurada.
4. **Não existe nada** → devolve.

## Como devolver
- Com os mesmos responsáveis, envolvidos, comentários e documentos da cópia; situação pendente; observação "Restaurada da agenda Projuris de 13/11".
- Cópia de segurança do estado atual antes de qualquer gravação.
- Nada de outras coordenações é tocado; nenhuma atividade existente é apagada ou sobrescrita.

## Entregas
- Planilha com as 237 e o resultado de cada uma (devolvida / já existia / alterada pela equipe / versão antiga).
- Lista separada dos prazos **já vencidos** (antes de 11/12) que estavam fora da agenda, para a coordenação avaliar perdas.

## Para não repetir
- Regra: nenhuma carga ou limpeza do Projuris apaga ou substitui atividade com data a partir de 16/11; versão antiga nunca sobrescreve a atual (registrar na memória do projeto).

## Detalhes técnicos
- Fonte: `bkp_tarefas_pos_corte_20261125` (+ `_resp`, `_env`, `_com`, `_doc`).
- Inserção com o ID original quando livre; comparação por TAR, `processo_id` e título normalizado.
