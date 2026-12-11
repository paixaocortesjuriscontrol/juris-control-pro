# Devolver as atividades do Projuris que sumiram em 25/11

## O que aconteceu (já conferido no banco em 10/12)
- As atividades da planilha do Jhon de 13/11 (agenda futura, 16/11 em diante) foram criadas no sistema.
- Em 25/11 uma limpeza das migrações antigas apagou 3.301 atividades com data depois de 13/11, com cópia de segurança antes.
- O novo backup do Projuris devolveu 3.064. **237 não voltaram** (60 prazos e 177 tarefas).
- Em parte dos processos, o backup trouxe a versão antiga da atividade (ex.: DEFESA FICTA no lugar de DEFESA, no 3002771-76.2026.8.06.0055), que depois foi cancelada.
- Lista completa: planilha de conferência entregue em 10/12.

## O que fazer
1. Gerar de novo a conferência atual das 237, marcando: prazo vencido (antes de 11/12) ou ainda a vencer; se já existe atividade igual no processo.
2. Devolver, a partir da cópia de segurança, as **188** sem nenhuma atividade de mesmo título no processo, com os mesmos responsáveis e envolvidos, situação pendente e uma observação "Restaurada da agenda Projuris de 13/11".
3. As outras 49 (têm atividade parecida) ficam para a equipe decidir na planilha.
4. Entregar à coordenação a lista dos prazos que **já venceram** sem estar na agenda, para avaliar perdas.
5. Regra para o futuro: nenhuma carga ou limpeza do Projuris apaga ou substitui atividade com data a partir de 16/11; versão antiga nunca sobrescreve a atual.

## Detalhes técnicos
- Fonte: tabelas `bkp_tarefas_pos_corte_20261125` (+ `_resp`, `_env`, `_com`, `_doc`).
- Inserção com os IDs originais quando livres; pular os que já existem.
- Backup antes de qualquer alteração.
