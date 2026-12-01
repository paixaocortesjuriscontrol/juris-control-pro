# Situação em etiqueta colorida (Minhas Responsabilidades e Painel)

## O que muda para a equipe

Hoje a situação aparece como texto cinza ou com uma bolinha. Ela vai virar uma etiqueta cheia de cor, com o nome da situação dentro, para o que ainda está pendente chamar atenção.

Cores padrão, válidas até a coordenação mudar:

| Situação | Cor |
|---|---|
| Pendente / Atrasado | Laranja |
| A confirmar / Em execução / Revisão / Minutado | Azul |
| Cumprido / Concluído / Verificado / Tratado | Verde |
| Protocolado / Baixado | Verde-azulado |
| Cancelado / Concluído sem sucesso | Cinza |
| Reagendado | Roxo |

Onde aparece:
- **Minhas Responsabilidades:** na etiqueta "Cumprida/Pendente" de cada linha.
- **Painel de Controle:** na coluna Situação do modo Lista e nas fichas das visões Kanban, Atividades e Equipe.

**Configuração por coordenação:** coordenadores e administradores ganham, na gestão da coordenação, o cartão "Cores das situações". Nele escolhem a cor de cada situação, e há um botão para voltar ao padrão. Cada atividade usa as cores da coordenação dela. Sem configuração, valem as cores padrão.

As regras de risquinho e de linha verde dos concluídos continuam iguais. Só muda a etiqueta da situação.

## Detalhes técnicos

- Coluna `coordenacoes.cores_situacoes jsonb` (status → chave de cor da paleta fixa, nunca hex livre), editável só por quem já pode gerir a coordenação (`_pode_gerir_coordenacao`), via update com retorno conferido.
- `src/lib/coresSituacao.ts`: paleta com tokens semânticos (classes bg/text/border), padrão por status e `corSituacao(status, coresCoordenacao)`. Teste unitário para padrão e para override.
- Hook `useCoresSituacaoCoordenacoes` (uma leitura de `id, cores_situacoes` das coordenações acessíveis, staleTime 10 min).
- Componente `SituacaoBadge` usado em `MinhasResponsabilidades.tsx`, `ListaAtividadesView.tsx`, `EquipeItensAgenda.tsx` e no Kanban/Atividades.
- Cartão novo na página de gestão da coordenação.
