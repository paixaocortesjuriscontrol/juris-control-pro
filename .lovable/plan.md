# Concluir em lote volta a valer para Protocolados/Baixados

## O que aconteceu

A reclamação procede. Na versão 10.5.69 o "Concluir em lote" passou a ignorar tudo o que já estava encerrado, e a regra incluiu **protocolado** e **baixado** nessa lista. Só que esse era justamente o uso da Jéssica: abrir Protocolados/Baixados, marcar os prazos protocolados pela equipe e concluí-los. Hoje o lote os deixa como estão, por isso continuam na tela. O filtro em si está correto: eles continuam protocolados.

## O que muda

1. **Protocolados e baixados entram no lote.** Ao concluir em lote, atividades protocoladas ou baixadas passam para concluídas e saem da tela Protocolados/Baixados, como antes.
2. **O que continua protegido.** Atividades já concluídas ou canceladas não são alteradas pelo lote, em nenhuma tela.
3. **Conferência mais clara.** O painel lateral direito de conferência mostra a situação atual de cada linha (Pendente, Protocolado, Baixado), para a pessoa ver o que está concluindo antes de confirmar.
4. **Desfazer último lote.** Continua valendo: um prazo que estava protocolado volta a protocolado, não a pendente.
5. **Central de Delegação.** Usa a mesma regra.
6. **Mantido da 10.5.69/10.5.70:** confirmação antes de gravar, marcações limpas ao mudar a Lista, item sem permissão fica de fora com aviso, atalho só mostra protocolados e baixados.

Nenhum dado é alterado e nada muda no Supabase.

## Detalhes técnicos

- `src/lib/planoConclusaoLote.ts`: tirar `protocolado/protocolada/baixado/baixada` de `SITUACOES_ENCERRADAS`; ajustar o texto do resumo.
- `src/lib/concluirItensEmLote.ts`: tirar `protocolado,baixado` de `ENCERRADAS_SQL` (trava do servidor).
- `ConferenciaLoteSheet.tsx` / `AcoesEmLoteDialog.tsx`: exibir a situação atual em cada linha com `SituacaoBadge`.
- `gravadorDesfazerLote.ts`: conferir que a restauração usa a situação anterior gravada (já agrupa por situação anterior); teste novo com item protocolado.
- Testes em `planoConclusaoLote.test.ts`: protocolado e baixado entram; cumprido e cancelado ficam de fora.
- Versão 10.5.75, manual, `src/lib/AGENTS.md` e memória `features/painel/concluir-em-lote.md` (corrigir a regra "protocolados, baixados nunca são alterados").
